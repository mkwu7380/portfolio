#!/usr/bin/env python3
"""Drift guard: do the committed pages match what the generator produces?

The pages are generated, so the real risk is a hand-edit to a generated file
that the next generation silently overwrites -- or the opposite, a generator
that no longer reproduces what is committed.

This regenerates the four pages into a scratch directory and compares them
byte-for-byte with the committed files. It also regenerates the JavaScript
data modules (projects.js, branch-tree.js) from the committed JSON and
compares those, because a hand-edited `projects.js` is exactly the drift
this pipeline exists to prevent.

Exit codes:
  0  committed output matches the generator output byte for byte
  1  drift found (the diff is printed)
  2  the generator itself failed

Usage:
  python3 tools/site/check_drift.py
"""
import difflib
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
GENERATOR = os.path.join(HERE, 'build_pages_v3.py')
PAGES = ['index.html', 'work.html', 'about.html', 'contact.html']

# Generated JS modules and the script that produces each one.
MODULES = [
    ('assets/js/data/projects.js', 'build_projects_js.py'),
    ('assets/js/data/branch-tree.js', 'build_branch_js.py'),
]


def diff_text(committed, generated):
    a = open(committed, encoding='utf-8').read().splitlines(keepends=True)
    b = open(generated, encoding='utf-8').read().splitlines(keepends=True)
    if a == b:
        return None
    return ''.join(difflib.unified_diff(
        a, b, fromfile='committed/' + os.path.basename(committed),
        tofile='generated/' + os.path.basename(generated), n=1))


def check_modules():
    """Regenerate the JS data modules into a scratch dir and diff them."""
    drift = []
    tmp = tempfile.mkdtemp(prefix='portfolio-modules-')
    env = dict(os.environ)
    env['PORTFOLIO_DATA_IN'] = os.path.join(REPO, 'assets', 'js', 'data')
    env['PORTFOLIO_DATA_OUT'] = tmp
    for rel, script in MODULES:
        proc = subprocess.run([sys.executable, os.path.join(HERE, script)],
                              cwd=REPO, env=env, capture_output=True, text=True)
        if proc.returncode != 0:
            sys.stderr.write(proc.stdout)
            sys.stderr.write(proc.stderr)
            sys.exit(2)
        committed = os.path.join(REPO, rel)
        generated = os.path.join(tmp, os.path.basename(rel))
        if not os.path.exists(generated):
            sys.stderr.write('%s did not produce %s\n' % (script, rel))
            sys.exit(2)
        if not os.path.exists(committed):
            drift.append(rel)
            sys.stdout.write('--- %s is missing from the repo ---\n' % rel)
            continue
        d = diff_text(committed, generated)
        if d:
            drift.append(rel)
            sys.stdout.write('--- %s differs ---\n' % rel)
            sys.stdout.write(d)
    return drift


def main():
    if not os.path.exists(GENERATOR):
        sys.exit('generator not found: %s' % GENERATOR)
    tmp = tempfile.mkdtemp(prefix='portfolio-drift-')
    env = dict(os.environ)
    env['PORTFOLIO_ROOT'] = tmp
    env['PORTFOLIO_SRC'] = os.path.join(HERE, 'index.source.html')
    try:
        proc = subprocess.run([sys.executable, GENERATOR], cwd=REPO, env=env,
                              capture_output=True, text=True)
    except OSError as exc:
        sys.exit('could not run the generator: %s' % exc)
    if proc.returncode != 0:
        sys.stderr.write(proc.stdout)
        sys.stderr.write(proc.stderr)
        sys.exit(2)

    drift = []
    for page in PAGES:
        committed = os.path.join(REPO, page)
        generated = os.path.join(tmp, page)
        if not os.path.exists(generated):
            sys.stderr.write('generator did not produce %s\n' % page)
            sys.exit(2)
        d = diff_text(committed, generated)
        if d:
            drift.append(page)
            sys.stdout.write('--- %s differs ---\n' % page)
            sys.stdout.write(d)

    drift.extend(check_modules())

    if drift:
        sys.stdout.write('\nDRIFT: %s\n' % ', '.join(drift))
        sys.exit(1)
    sys.stdout.write('no drift: %s match the generator output\n'
                     % ', '.join(PAGES))
    sys.stdout.write('no drift: %s match the generator output\n'
                     % ', '.join(rel for rel, _ in MODULES))


if __name__ == '__main__':
    main()
