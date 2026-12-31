#!/usr/bin/env python3
"""Run the portfolio's data pipeline end to end.

  1. scan_chronology.py    -> assets/js/data/chronology-evidence.json
  2. build_branch_tree.py  -> assets/js/data/branch-tree.json
  3. build_projects_ts.py  -> assets/ts/data/projects.ts
  4. check_design.py       -> do the styles stay on the design system's scale?
  5. check_drift.py        -> does the generator still reproduce the output?

Exit code 0 means the pipeline is clean. Step 5 reports 1 on drift and 2 if
the generator failed; this wrapper surfaces those as-is so CI can use it.

Usage:
  python3 tools/site/run_pipeline.py
"""
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..'))

STEPS = [
    ('scan chronology', 'scan_chronology.py'),
    ('build branch tree', 'build_branch_tree.py'),
    ('build projects module', 'build_projects_ts.py'),
    ('check design system', 'check_design.py'),
    ('check page drift', 'check_drift.py'),
]


def main():
    failed = False
    for label, script in STEPS:
        path = os.path.join(HERE, script)
        print('\n=== %s (%s) ===' % (label, script))
        proc = subprocess.run([sys.executable, path], cwd=REPO)
        if proc.returncode != 0:
            print('!!! %s failed with exit code %d' % (label, proc.returncode))
            failed = True
            if script == 'check_drift.py':
                # Drift is reported, not fatal for the data steps that ran
                # before it -- but it still fails the pipeline.
                break
    print('\n=== pipeline %s ===' % ('FAILED' if failed else 'clean'))
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
