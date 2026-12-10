#!/usr/bin/env python3
"""Scan the 19 catalogue projects for verifiable chronology evidence.

Writes assets/js/data/chronology-evidence.json. Every value is derived from
Git metadata or filesystem timestamps on this machine -- nothing is estimated.
Projects with no Git history fall back to the earliest own-source file
timestamp, and that fallback is recorded explicitly in the output so the
dataset can distinguish "verified by Git" from "earliest file on disk".
"""
import json
import os
import re
import subprocess
import datetime
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from siteutil import data_dir_out, write_json_if_changed  # noqa: E402

PROJECTS = os.path.expanduser('~/project')

# index -> ordered candidate roots (first existing wins for the primary path,
# every candidate is still scanned so the evidence file records the alternatives)
ROOTMAP = {
    '01': ['gaitflow'],
    '02': ['job-hunter'],
    '03': ['hermes/profiles'],
    # Frienture is two repos, both on disk: the web front end (`frienture`,
    # intact, origin wuchunkin/frienture) and the iOS client (`frienture_ios`,
    # whose .git lost HEAD, config and the older objects). Both are scanned;
    # the date comes from the intact one, never from the partial one.
    '04': ['frienture', 'frienture_ios'],
    '05': ['vrm-pipeline'],
    '06': ['mk_ai_setup'],
    '07': ['Jellyfish'],
    '08': ['ai-drama'],
    '09': ['campus_api'],
    '10': ['taskflow'],
    '11': ['hermes/projects/ig-research'],
    '12': ['hermes/projects/trading/research/swing_signal'],
    '13': ['hermes/projects/trading/research'],
    '14': ['jawline-3d'],
    '15': ['leg-slim'],
    '16': ['mesh-avatar-studio'],
    # EveryCompanyClaw's real source is the published-site repo; the
    # openclaw/personal path holds only a job-hunter backup mirror.
    '17': ['hermes/projects/company/site', 'openclaw/personal'],
    '18': ['hermes/projects/personal/scripts'],
    '19': ['cfa-revise'],
}

# Directories that are dependencies, vendored code or generated output.
SKIP_DIRS = {
    '.git', 'node_modules', 'build', 'Build', 'Pods', 'DerivedData', '.next',
    'dist', 'out', 'vendor', '.venv', 'venv', 'venv2', 'env', '__pycache__',
    '.cache', 'coverage', '.build', 'Temp', '.dart_tool', '.idea', '.vscode',
    'site-packages', 'models', 'checkpoints', 'pretrained_models', 'third_party',
    '3rdparty', 'external', 'upstream', 'clones', 'charakuru', 'sf3d', 'sf3d-arm',
    'Wav2Lip', 'cosyvoice.cpp', 'cosyvoice-runtime', 'stable-fast-3', 'bin',
    'obj', 'include', 'lib', 'share', 'assets', 'media', 'img', 'images',
    'fonts', 'screenshots', 'video', 'audio', 'backups', 'legacy-archive',
    'Pods', 'Carthage', 'DerivedData', 'logs', 'log', 'data', 'datasets',
}
SKIP_EXT = {
    '.png', '.jpg', '.jpeg', '.webp', '.gif', '.mp4', '.mov', '.mp3', '.wav',
    '.heic', '.pdf', '.safetensors', '.ckpt', '.pth', '.bin', '.onnx', '.pt',
    '.so', '.dylib', '.a', '.jar', '.zip', '.tar', '.gz', '.woff', '.woff2',
    '.ttf', '.otf', '.mp3', '.sqlite', '.db', '.csv', '.jsonl', '.lock', '.iso',
}
CODE_EXT = {
    '.py', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.swift', '.kt', '.kts',
    '.java', '.go', '.rs', '.rb', '.php', '.sh', '.bash', '.zsh', '.html',
    '.css', '.scss', '.md', '.txt', '.toml', '.cfg', '.ini', '.gradle', '.m',
    '.mm', '.c', '.cpp', '.h', '.hpp', '.vue', '.svelte', '.sql', '.ipynb',
    '.proto', '.conf', '.xml', '.yaml', '.yml', '.json', '.dockerfile',
}


def git(root, *args):
    try:
        p = subprocess.run(('git', '-C', root) + args, capture_output=True,
                           text=True, timeout=60)
        return p.stdout.strip() if p.returncode == 0 else ''
    except Exception:
        return ''


def find_git_repos(root, depth=3):
    """Return git repos at root and nested up to `depth` levels."""
    repos = []
    if not os.path.isdir(root):
        return repos

    def walk(d, level):
        if level > depth:
            return
        try:
            entries = os.listdir(d)
        except OSError:
            return
        for name in entries:
            if name in SKIP_DIRS:
                continue
            full = os.path.join(d, name)
            if not os.path.isdir(full):
                continue
            if name == '.git':
                repos.append(d)
                return  # nested repo: do not descend into it
            walk(full, level + 1)

    if os.path.isdir(os.path.join(root, '.git')):
        repos.append(root)
    else:
        walk(root, 1)
    return repos


def repo_evidence(repo):
    first_ad = git(repo, 'log', '--all', '--format=%ad', '--date=short')
    first_cd = git(repo, 'log', '--all', '--format=%cd', '--date=short')
    dates = sorted(first_ad.split('\n')) if first_ad else []
    cdates = sorted(first_cd.split('\n')) if first_cd else []
    authors = {}
    raw = git(repo, 'log', '--all', '--format=%an <%ae>')
    for line in raw.split('\n'):
        if line.strip():
            authors[line.strip()] = authors.get(line.strip(), 0) + 1
    remote = git(repo, 'remote', 'get-url', 'origin') or git(repo, 'config', '--get', 'remote.origin.url')
    # Commits authored under MK's own identities. The same person commits
    # under more than one name (wuchunkin, Michael Wu, mk, mkwu7380), so
    # authorship is matched by name pattern rather than a single handle.
    mk_commits = 0
    mk_first = None
    for pattern in ('mkwu7380', 'wuchunkin', 'Michael Wu', 'mk@'):
        out = git(repo, 'log', '--all', '--reverse', '--author=' + pattern,
                  '--format=%ad', '--date=short')
        rows = [x for x in out.split('\n') if x.strip()]
        mk_commits += len(rows)
        if rows and (mk_first is None or rows[0] < mk_first):
            mk_first = rows[0]
    return {
        'repo': os.path.relpath(repo, PROJECTS),
        'commits_all_refs': int(git(repo, 'rev-list', '--count', '--all') or 0),
        'first_author_date': dates[0] if dates else None,
        'last_author_date': dates[-1] if dates else None,
        'first_committer_date': cdates[0] if cdates else None,
        'last_committer_date': cdates[-1] if cdates else None,
        'origin': remote or None,
        'authors': sorted(authors.items(), key=lambda kv: -kv[1])[:4],
        'mk_commits': mk_commits,
        'mk_first_author_date': mk_first,
    }


def partial_repo_evidence(repo):
    """Read the commits that survive in a damaged repo, without touching it.

    A .git with objects but no HEAD is not a repository to git, so `git log`
    sees nothing and the project would fall back to file mtimes. The objects
    are copied to a temp dir, given a HEAD, and every commit object in it is
    listed. Parents may be missing, so this is a floor on the history, not
    its start, and it is labelled `partial`."""
    import shutil
    import tempfile
    gd = os.path.join(repo, '.git')
    if not os.path.isdir(os.path.join(gd, 'objects')):
        return None
    with tempfile.TemporaryDirectory() as tmp:
        copy = os.path.join(tmp, 'g')
        shutil.copytree(gd, copy, symlinks=True)
        if not os.path.exists(os.path.join(copy, 'HEAD')):
            with open(os.path.join(copy, 'HEAD'), 'w') as fh:
                fh.write('ref: refs/heads/__scan\n')
        if not os.path.exists(os.path.join(copy, 'config')):
            with open(os.path.join(copy, 'config'), 'w') as fh:
                fh.write('[core]\n\trepositoryformatversion = 0\n\tbare = true\n')

        def g(*args):
            p = subprocess.run(('git', '--git-dir', copy) + args, capture_output=True, text=True, timeout=60)
            return p.stdout if p.returncode == 0 else ''
        listing = g('cat-file', '--batch-all-objects', '--batch-check')
        shas = [ln.split()[0] for ln in listing.splitlines() if ln.split()[1:2] == ['commit']]
        rows, missing = [], 0
        for sha in shas:
            body = g('cat-file', '-p', sha)
            hdr = dict()
            for ln in body.split('\n\n', 1)[0].splitlines():
                k, _, v = ln.partition(' ')
                hdr.setdefault(k, v)
            parent = hdr.get('parent')
            if parent and not g('cat-file', '-t', parent).strip():
                missing += 1
            ts = lambda v: datetime.datetime.fromtimestamp(int(v.rsplit(' ', 2)[-2])).strftime('%Y-%m-%d')
            who = hdr.get('author', '').rsplit(' ', 2)[0]
            rows.append((ts(hdr['author']), ts(hdr['committer']), who))
    if not rows:
        return None
    ad = sorted(r[0] for r in rows)
    cd = sorted(r[1] for r in rows)
    authors = {}
    for r in rows:
        authors[r[2]] = authors.get(r[2], 0) + 1
    return {
        'repo': os.path.relpath(repo, PROJECTS),
        'partial': True,
        'note': '.git has no HEAD/config; %d surviving commit objects, %d with missing parents' % (len(rows), missing),
        'commits_all_refs': 0,
        'surviving_commits': len(rows),
        'first_author_date': ad[0], 'last_author_date': ad[-1],
        'first_committer_date': cd[0], 'last_committer_date': cd[-1],
        'origin': None,
        'authors': sorted(authors.items(), key=lambda kv: -kv[1])[:4],
        'mk_commits': sum(n for a, n in authors.items() if re.search(r'wuchunkin|mkwu7380|Michael Wu|mk@', a)),
        'mk_first_author_date': ad[0],
    }


def scan_repo(repo):
    # A broken .git is not a repo to git, and `git -C` then walks up to any
    # enclosing repo and reports that one's history. Only trust git when it
    # resolves to this very directory.
    top = git(repo, 'rev-parse', '--show-toplevel')
    if top and os.path.realpath(top) == os.path.realpath(repo):
        return repo_evidence(repo)
    return partial_repo_evidence(repo) or {
        'repo': os.path.relpath(repo, PROJECTS), 'commits_all_refs': 0,
        'first_author_date': None, 'last_author_date': None,
        'first_committer_date': None, 'last_committer_date': None,
        'origin': None, 'authors': [], 'mk_commits': 0, 'mk_first_author_date': None}


def earliest_own_file(root):
    best = None
    best_path = None
    for d, dirs, files in os.walk(root):
        dirs[:] = [x for x in dirs if x not in SKIP_DIRS]
        for f in files:
            if f.startswith('.'):
                continue
            ext = os.path.splitext(f)[1].lower()
            if ext in SKIP_EXT or ext not in CODE_EXT:
                continue
            p = os.path.join(d, f)
            try:
                m = os.path.getmtime(p)
            except OSError:
                continue
            if best is None or m < best:
                best = m
                best_path = os.path.relpath(p, root)
    if best is None:
        return None, None
    return datetime.datetime.fromtimestamp(best).strftime('%Y-%m-%d'), best_path


def main():
    out = {
        'generated': datetime.datetime.now().strftime('%Y-%m-%dT%H:%M:%S'),
        'machine': PROJECTS,
        'method': {
            'git': 'git log --all --format=%ad --date=short (author date) and %cd (committer date)',
            'fallback': 'earliest own-source file mtime, excluding dependencies, vendored code, media and build output',
        },
        'projects': {},
    }
    for idx, candidates in ROOTMAP.items():
        entry = {'candidates': []}
        for rel in candidates:
            root = os.path.join(PROJECTS, rel)
            if not os.path.isdir(root):
                entry['candidates'].append({'path': rel, 'exists': False})
                continue
            repos = find_git_repos(root)
            cand = {'path': rel, 'exists': True, 'repos': [scan_repo(r) for r in repos]}
            date, path = earliest_own_file(root)
            cand['earliest_own_file'] = {'date': date, 'file': path}
            entry['candidates'].append(cand)
        # primary = first existing candidate
        primary = next((c for c in entry['candidates'] if c.get('exists')), None)
        if primary:
            gitrepos = [r for r in primary['repos'] if r['commits_all_refs']]
            if gitrepos:
                best = max(gitrepos, key=lambda r: r['commits_all_refs'])
                entry['since'] = best['first_author_date']
                entry['basis'] = 'git-first-author-date'
                entry['repo'] = best['repo']
                entry['commits'] = best['commits_all_refs']
                entry['origin'] = best['origin']
                entry['authors'] = best['authors']
                entry['last_author_date'] = best['last_author_date']
            else:
                entry['since'] = primary['earliest_own_file']['date']
                entry['basis'] = 'earliest-own-file-mtime'
                entry['repo'] = primary['path']
                entry['evidence_file'] = primary['earliest_own_file']['file']
        entry['candidates'] = [
            {'path': c['path'], 'exists': c.get('exists', False),
             'repos': [dict({'repo': r['repo'], 'commits': r['commits_all_refs'],
                             'first': r['first_author_date'], 'last': r['last_author_date'],
                             'origin': r['origin']},
                            **({'partial': True, 'surviving_commits': r['surviving_commits'],
                                'note': r['note']} if r.get('partial') else {}))
                       for r in c.get('repos', [])]}
            for c in entry['candidates']]
        out['projects'][idx] = entry

    OUT = os.path.join(data_dir_out(), 'chronology-evidence.json')
    changed = write_json_if_changed(OUT, out)
    print(('wrote   ' if changed else 'unchanged ') + os.path.abspath(OUT))
    for idx in sorted(out['projects']):
        e = out['projects'][idx]
        print(' ', idx, e.get('since'), e.get('basis'), e.get('repo'))


if __name__ == '__main__':
    main()
