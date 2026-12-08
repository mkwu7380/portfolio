#!/usr/bin/env python3
"""Generate assets/js/data/projects.js from the JSON catalogue.

`projects.js` used to be hand-maintained, which meant the same 19 projects
lived in two files that could disagree. It is now generated: `projects.json`
is the catalogue of record, `categories.json` holds the category labels, and
this script writes the ES module the site imports.

The module is emitted as plain JSON literals inside `export const` bindings.
JSON is a subset of JavaScript, so the output needs no bespoke serialiser --
but the key order and spacing are fixed here so the file stays diff-friendly.

Usage:
  python3 tools/site/build_projects_js.py
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from siteutil import data_dir_in, data_dir_out, write_text_if_changed  # noqa: E402

BANNER = """// GENERATED FILE -- do not edit.
//
// Source: assets/js/data/projects.json, assets/js/data/categories.json,
//         assets/js/data/platforms.json
// Regenerate: python3 tools/site/build_projects_js.py
//
// One entry per project.
// i = index, t = title, tag = short stack line, p = platforms it runs on,
// l = lede, b = bullets, g = tech tags, c = category keys.
"""


def js_literal(value, indent=0):
    """Render a Python value as a JavaScript literal.

    JSON is valid JavaScript expression syntax, so this is a thin wrapper that
    only adds the trailing commas JavaScript allows and JSON does not.
    """
    text = json.dumps(value, indent=2, ensure_ascii=False)
    if indent:
        pad = ' ' * indent
        lines = text.split('\n')
        text = lines[0] + '\n' + '\n'.join(pad + ln for ln in lines[1:])
    return text


def build_tags(projects):
    """Distinct tech tags across every project, with the projects that use them.

    Returns the raw tag -> indices map. The ordering is applied in the
    generated module, not here: the site has always sorted tags with
    `localeCompare`, which uses ICU collation and orders "Diffusion" before
    "DRF". Python's codepoint sort puts "DRF" first, so reimplementing the
    comparison here would silently reshuffle the filter chips.
    """
    counts = {}
    for p in projects:
        for tag in p.get('g', []):
            counts.setdefault(tag, []).append(p['i'])
    return counts


def main():
    src = data_dir_in()
    dst = data_dir_out()

    with open(os.path.join(src, 'projects.json'), encoding='utf-8') as fh:
        projects = json.load(fh)
    with open(os.path.join(src, 'categories.json'), encoding='utf-8') as fh:
        categories = json.load(fh)
    with open(os.path.join(src, 'platforms.json'), encoding='utf-8') as fh:
        platforms = json.load(fh)

    if not isinstance(projects, list) or not projects:
        raise SystemExit('projects.json must be a non-empty list')
    if not isinstance(categories, list) or not categories:
        raise SystemExit('categories.json must be a non-empty list')
    if not isinstance(platforms, list) or not platforms:
        raise SystemExit('platforms.json must be a non-empty list')

    # Every project needs the fields the site reads; a missing one would show
    # up as "undefined" in the UI, so it fails the build instead.
    required = ('i', 't', 'tag', 'p', 'l', 'b', 'g', 'c')
    for p in projects:
        missing = [k for k in required if k not in p]
        if missing:
            raise SystemExit('project %s is missing %s' % (p.get('i', '?'), ', '.join(missing)))

    known = {c['key'] for c in categories}
    for p in projects:
        unknown = [c for c in p['c'] if c not in known]
        if unknown:
            raise SystemExit('project %s uses unknown categories: %s'
                             % (p['i'], ', '.join(unknown)))

    # A project with no platform, or one that names a platform the site has
    # no label for, would render a blank chip — refuse it.
    known_plat = {x['key'] for x in platforms}
    for p in projects:
        if not p['p']:
            raise SystemExit('project %s lists no platform' % p['i'])
        unknown = [x for x in p['p'] if x not in known_plat]
        if unknown:
            raise SystemExit('project %s uses unknown platforms: %s'
                             % (p['i'], ', '.join(unknown)))

    out = []
    out.append(BANNER)
    out.append('export const PROJECTS = ' + js_literal(projects) + ';')
    out.append('')
    out.append('export const CATEGORIES = ' + js_literal(categories) + ';')
    out.append('')
    out.append('export const PLATFORMS = ' + js_literal(platforms) + ';')
    out.append('')
    out.append("""// Distinct tech tags across every project, with the projects that use them.
// The sort lives here so it uses `localeCompare`, matching the ordering the
// site has always shown.
export const TAGS = (() => {
  const m = new Map();
  for (const p of PROJECTS) {
    for (const t of p.g) {
      if (!m.has(t)) m.set(t, []);
      m.get(t).push(p.i);
    }
  }
  return [...m.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
})();""")
    out.append('')

    path = os.path.join(dst, 'projects.js')
    changed = write_text_if_changed(path, '\n'.join(out))
    print(('wrote   ' if changed else 'unchanged ') + path)
    print('projects: %d  categories: %d  tags: %d'
          % (len(projects), len(categories), len(build_tags(projects))))


if __name__ == '__main__':
    main()
