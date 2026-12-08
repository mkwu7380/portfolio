#!/usr/bin/env python3
"""Generate assets/js/data/branch-tree.js from branch-tree.json.

The site cannot fetch JSON at runtime: `file://` blocks `fetch`, and the
portfolio has to work when opened from disk as well as over Pages. So the
branch tree -- the CV spine and the projects hanging off it -- is shipped as
an ES module, the same way `projects.js` is.

`branch-tree.json` stays the canonical file: it holds the evidence fields
(`basis`, `repo`, `commits`) and is what the pipeline and the handoff
describe. This module is what the browser imports.

Usage:
  python3 tools/site/build_branch_js.py
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from siteutil import data_dir_in, data_dir_out, write_text_if_changed  # noqa: E402
from build_projects_js import js_literal  # noqa: E402

BANNER = """// GENERATED FILE -- do not edit.
//
// Source: assets/js/data/branch-tree.json
// Regenerate: python3 tools/site/build_branch_js.py
//
// The CV spine (stages) and the projects hanging off it (nodes).
// stages[]: id, kind, role, since, until, period, bullets, skills
// nodes[]:  i, t, tag, l, since, basis, stage, link, seq, evidence
"""


def main():
    src = data_dir_in()
    dst = data_dir_out()

    with open(os.path.join(src, 'branch-tree.json'), encoding='utf-8') as fh:
        tree = json.load(fh)

    stages = tree.get('stages') or []
    nodes = tree.get('nodes') or []
    if not stages or not nodes:
        raise SystemExit('branch-tree.json has no stages or no nodes')

    stage_ids = {s['id'] for s in stages}
    for n in nodes:
        if n.get('stage') and n['stage'] not in stage_ids:
            raise SystemExit('node %s points at unknown stage %s' % (n['i'], n['stage']))

    out = []
    out.append(BANNER)
    out.append('export const STAGES = ' + js_literal(stages) + ';')
    out.append('')
    out.append('export const NODES = ' + js_literal(nodes) + ';')
    out.append('')
    out.append("""/** The nodes under a stage, in catalogue order. */
export function nodesForStage(stageId) {
  return NODES.filter((n) => n.stage === stageId);
}

/** The stage a node hangs off, or null. */
export function stageOf(nodeId) {
  const n = NODES.find((x) => x.i === nodeId);
  return n ? STAGES.find((s) => s.id === n.stage) || null : null;
}""")
    out.append('')

    path = os.path.join(dst, 'branch-tree.js')
    changed = write_text_if_changed(path, '\n'.join(out))
    print(('wrote   ' if changed else 'unchanged ') + path)
    print('stages: %d  nodes: %d' % (len(stages), len(nodes)))


if __name__ == '__main__':
    main()
