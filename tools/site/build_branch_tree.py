#!/usr/bin/env python3
"""Build assets/js/data/branch-tree.json -- the canonical CV -> project tree.

Sources, in priority order:
  1. tools/site/source/master_cv.md      (frozen copy of the authoritative CV)
  2. assets/js/data/projects.json        (the 19-project catalogue)
  3. assets/js/data/chronology-evidence.json  (output of scan_chronology.py)

Every node in the tree carries the evidence that produced it, so the site can
show a date only when one was actually verified. Nothing here is estimated:
if a project has no verified start date it gets `since: null` and the UI sorts
it by catalogue order instead of pretending a date exists.

Stages are the CV's professional roles, in CV order (most recent first).
Projects attach to the stage they were built during, using the verified start
date against the role's date range from the CV.
"""
import json
import os
import re
import datetime
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from siteutil import data_dir_in, data_dir_out, write_json_if_changed  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
CV = os.path.join(HERE, 'source', 'master_cv.md')
PROJECTS = os.path.join(data_dir_in(), 'projects.json')
EVIDENCE = os.path.join(data_dir_in(), 'chronology-evidence.json')
OUT = os.path.join(data_dir_out(), 'branch-tree.json')

MONTHS = {m: i + 1 for i, m in enumerate(
    ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'])}
# A real month alternation: a loose [A-Za-z]{3} would match the tail of
# a word glued to a year, e.g. "...York2018" -> "ork2018".
MONTH_RE = r'(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s*'
# Optional form: the month may be absent ("2018 - 2021", "2026 - Present").
MONTH_OPT = r'(?:' + MONTH_RE + r')?'


def parse_date_range(text):
    """Parse the CV's several date styles into ('YYYY-MM', 'YYYY-MM').

    Handles 'Sep 2024 - Jun 2026', '2018 - 2021' and '2026 - Present'.
    """
    if not text:
        return None, None
    parts = [p.strip() for p in text.split('-')]
    out = []
    for part in parts:
        if not part or part.lower() == 'present':
            continue
        m = re.match(r'([A-Za-z]{3})?\s*(\d{4})', part)
        if not m:
            continue
        if m.group(1):
            mon = MONTHS.get(m.group(1).lower()[:3])
            if not mon:
                continue
            out.append('%s-%02d' % (m.group(2), mon))
        else:
            out.append('%s-01' % m.group(2))
    if not out:
        return None, None
    if len(out) == 1:
        # "2026 - Present" (or a bare year) is open-ended.
        if 'present' in text.lower():
            return out[0], None
        return out[0], out[0]
    return out[0], out[1]


def parse_cv_stages(cv_text):
    """Pull the career spine out of the CV.

    The spine is every dated anchor in MK's CV in chronological order:
    education, the professional roles, and the personal-project era. Roles are
    listed newest-first in the CV, so they get reversed here.
    """
    stages = []

    edu = re.search(r'##\s*EDUCATION(.*?)(?=\n##\s|\Z)', cv_text, re.S)
    if edu:
        # The CV writes "University of York2018 - 2021" with no separator, so
        # the year range is matched independently of the degree title. The
        # leading \b stops the pattern from backtracking into the previous
        # word ("...York2018" would otherwise match as "ork2018").
        for m in re.finditer(r'(BSc|MSc)([^\n]*?)\s*(' + MONTH_OPT + r'\d{4}\s*-\s*' + MONTH_OPT + r'\d{4})',
                             edu.group(1)):
            since, until = parse_date_range(m.group(3))
            stages.append({
                'kind': 'education',
                'role': (m.group(1) + m.group(2)).strip(),
                'since': since,
                'until': until,
                'period': m.group(3),
                'bullets': [],
                'skills': None,
            })

    block = re.search(r'##\s*PROFESSIONAL EXPERIENCE(.*?)(?=\n##\s|\Z)',
                      cv_text, re.S)
    if not block:
        raise SystemExit('no professional experience section in CV')
    roles = []
    for m in re.finditer(r'###\s*(.+?)\n(.*?)(?=\n###\s|\Z)', block.group(1), re.S):
        title = m.group(1).strip()
        body = m.group(2).strip()
        dates = re.search(r'(' + MONTH_OPT + r'\d{4}\s*-\s*' + MONTH_OPT + r'\d{4})', body)
        since, until = parse_date_range(dates.group(1)) if dates else (None, None)
        bullets = [re.sub(r'\s+', ' ', b.strip()).lstrip('- ').strip()
                   for b in body.split('\n') if b.strip().startswith('- ')]
        skills = None
        sm = re.search(r'\*\*Skills Used:\*\*\s*(.+)', body)
        if sm:
            skills = [s.strip() for s in sm.group(1).split(',') if s.strip()]
        roles.append({
            'kind': 'role',
            'role': title,
            'since': since,
            'until': until,
            'period': dates.group(1) if dates else None,
            'bullets': bullets,
            'skills': skills,
        })
    # CV lists roles newest-first; the tree reads oldest-first.
    roles.reverse()
    stages.extend(roles)

    # The CV's personal-projects section: named projects with their own
    # date ranges, which is where most of the own-work catalogue lives.
    personal = re.search(r'##\s*PERSONAL PROJECTS(.*?)(?=\n##\s|\Z)', cv_text, re.S)
    if personal:
        for m in re.finditer(r'###\s*(.+?)\n(.*?)(?=\n###\s|\Z)', personal.group(1), re.S):
            title = m.group(1).strip()
            body = m.group(2).strip()
            dates = re.search(r'(' + MONTH_OPT + r'\d{4}\s*-\s*(?:' + MONTH_OPT + r'\d{4}|Present))', body)
            since, until = parse_date_range(dates.group(1)) if dates else (None, None)
            bullets = [re.sub(r'\s+', ' ', b.strip()).lstrip('- ').strip()
                       for b in body.split('\n') if b.strip().startswith('- ')]
            skills = None
            sm = re.search(r'\*\*Skills Used:\*\*\s*(.+)', body)
            if sm:
                skills = [s.strip() for s in sm.group(1).split(',') if s.strip()]
            stages.append({
                'kind': 'personal',
                'role': title,
                'since': since,
                'until': until,
                'period': dates.group(1) if dates else None,
                'bullets': bullets,
                'skills': skills,
            })

    # A derived anchor for own work that is not named in the CV. It is not a
    # CV section -- it exists so uncredited 2026 work is not silently
    # attached to a CV personal project it has nothing to do with.
    employment = [s for s in stages if s['kind'] == 'role' and s['until']]
    if employment:
        last = max(employment, key=lambda s: s['until'])
        # The CV role reads "Software Developer, Octopus Cards Limited
        # (Appnovation Secondment)" -- the employer is the part after the comma.
        employer = last['role'].split(',', 1)[1] if ',' in last['role'] else last['role']
        employer = employer.split('(')[0].strip()
        stages.append({
            'kind': 'ownwork',
            'role': 'Own work since leaving %s' % employer,
            'since': last['until'],
            'until': None,
            'period': None,
            'bullets': [],
            'skills': None,
        })

    for i, s in enumerate(stages, 1):
        s['id'] = 'stage-%d' % i
    return stages


# CV personal-project title -> catalogue project index. These are the three
# own-work entries the CV names explicitly; the catalogue titles differ, so
# the link is stated here rather than guessed by fuzzy matching.
CV_PERSONAL_MAP = {
    '03': 'AI Operations Assistant Platform',
    '05': 'Self-Hosted Generative AI Image & Video Pipeline',
    '02': 'Job Application Automation Pipeline',
}


def overlaps(date_str, stage):
    if not date_str or not stage['since'] or not stage['until']:
        return False
    return stage['since'] <= date_str <= stage['until']


def main():
    cv_text = open(CV, encoding='utf-8').read()
    stages = parse_cv_stages(cv_text)
    projects = json.load(open(PROJECTS, encoding='utf-8'))
    evidence = json.load(open(EVIDENCE, encoding='utf-8'))['projects']

    nodes = []
    personal_by_title = {s['role']: s['id'] for s in stages if s['kind'] == 'personal'}
    for p in projects:
        idx = p['i']
        ev = evidence.get(idx, {})
        since = ev.get('since')
        basis = ev.get('basis')
        repo = ev.get('repo')
        commits = ev.get('commits')
        origin = ev.get('origin')
        # 1. The CV names this project explicitly -> that is the strongest link.
        stage_id = personal_by_title.get(CV_PERSONAL_MAP.get(idx, ''))
        link = 'cv-named' if stage_id else None
        # 2. Otherwise place it by its verified start date against the CV's
        #    dated anchors (education and professional roles).
        if not stage_id:
            for s in stages:
                if s['kind'] == 'personal':
                    continue
                if overlaps(since, s):
                    stage_id = s['id']
                    link = 'date-overlap'
                    break
        # 3. Own work that started after the last employment anchor: it sits
        #    in the personal era. The CV's personal projects are open-ended
        #    (2026 - Present), so the newest one is the era's anchor.
        if not stage_id and since:
            dated = [s for s in stages if s['kind'] != 'personal' and s['since']]
            last_employment = max(dated, key=lambda s: s['until'] or s['since']) if dated else None
            if last_employment and since > (last_employment['until'] or last_employment['since']):
                own = [s for s in stages if s['kind'] == 'ownwork']
                if own:
                    stage_id = own[0]['id']
                    link = 'after-employment'
        # 4. Nothing dated it, or the date predates the CV: fall back to the
        #    nearest anchor so the tree never has an orphan leaf.
        if not stage_id:
            dated = [s for s in stages if s['since']]
            personal = [s for s in stages if s['kind'] == 'personal']
            if since and dated:
                earliest = min(dated, key=lambda s: s['since'])
                latest = max(dated, key=lambda s: s['since'])
                stage_id = (earliest['id'] if since < earliest['since']
                            else latest['id'])
                link = 'nearest'
            elif personal:
                own = [s for s in stages if s['kind'] == 'ownwork']
                stage_id = own[0]['id'] if own else personal[0]['id']
                link = 'undated-ownwork'
            elif dated:
                stage_id = dated[0]['id']
                link = 'undated-first'
        nodes.append({
            'i': idx,
            't': p['t'],
            'tag': p.get('tag'),
            'l': p.get('l'),
            'since': since,
            'basis': basis,
            'evidence': {
                'repo': repo,
                'commits': commits,
                'origin': origin,
                'file': ev.get('evidence_file'),
            },
            'stage': stage_id,
            'link': link,
        })

    # Chronological order. Projects without a verified date keep catalogue
    # order and sort after the dated ones.
    dated = sorted([n for n in nodes if n['since']],
                   key=lambda n: (n['since'], n['i']))
    undated = [n for n in nodes if not n['since']]
    order = dated + undated
    for pos, n in enumerate(order, 1):
        n['seq'] = pos

    out = {
        'generated': datetime.datetime.now().strftime('%Y-%m-%dT%H:%M:%S'),
        'cvSource': 'tools/site/source/master_cv.md',
        'evidenceSource': 'assets/js/data/chronology-evidence.json',
        'stages': stages,
        'nodes': order,
        'undatedCount': len(undated),
    }
    changed = write_json_if_changed(OUT, out)
    print(('wrote   ' if changed else 'unchanged ') + OUT)
    print('stages:', len(stages), 'nodes:', len(nodes), 'undated:', len(undated))
    for n in order:
        print('  %2d %-34s %-12s %-24s %s' % (
            n['seq'], n['t'][:34], n['since'] or '-',
            n['stage'] or '(before stages)', n['basis'] or '-'))


if __name__ == '__main__':
    main()
