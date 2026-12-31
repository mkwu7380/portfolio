#!/usr/bin/env python3
"""Generate assets/ts/data/projects.ts from the JSON catalogue.

The module used to be hand-maintained, which meant the same projects
lived in two files that could disagree. It is now generated: `projects.json`
is the catalogue of record, `categories.json` holds the category labels, and
this script writes the TypeScript module the site imports.

The module is emitted as plain JSON literals inside `export const` bindings.
JSON is a subset of JavaScript, so the output needs no bespoke serialiser --
but the key order and spacing are fixed here so the file stays diff-friendly.

Usage:
  python3 tools/site/build_projects_ts.py
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from siteutil import REPO, data_dir_in, write_text_if_changed  # noqa: E402

BANNER = """// GENERATED FILE -- do not edit.
//
// Source: assets/js/data/projects.json, assets/js/data/categories.json,
//         assets/js/data/platforms.json
// Regenerate: python3 tools/site/build_projects_ts.py
//
// One entry per project.
// i = index, t = title, tag = short stack line, p = platforms it runs on,
// l = lede, b = bullets, g = tech tags, c = category keys.
"""


TYPES = """export interface Project {
  i: string; t: string; tag: string; p: string[]; l: string; b: string[]; g: string[]; c: string[];
  /** App Store link, for the apps that have one. */
  store?: string;
}
export interface Label { key: string; label: string; blurb: string }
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


def main():
    src = data_dir_in()
    dst = os.environ.get('PORTFOLIO_DATA_OUT') or os.path.join(REPO, 'assets', 'ts', 'data')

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
    out.append(TYPES)
    out.append('export const PROJECTS: Project[] = ' + js_literal(projects) + ';')
    out.append('')
    out.append('export const CATEGORIES: Label[] = ' + js_literal(categories) + ';')
    out.append('')
    out.append('export const PLATFORMS: Label[] = ' + js_literal(platforms) + ';')
    out.append('')
    path = os.path.join(dst, 'projects.ts')
    changed = write_text_if_changed(path, '\n'.join(out))
    print(('wrote   ' if changed else 'unchanged ') + path)
    print('projects: %d  categories: %d' % (len(projects), len(categories)))


if __name__ == '__main__':
    main()
