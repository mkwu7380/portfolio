#!/usr/bin/env python3
"""Generate the five static pages of the portfolio from the single-page source.

The source file is the already-verified deployed index.html. We split it on
its section markers and re-assemble the pages, so every project card,
timeline entry, stack row and contact link is carried over byte-for-byte.
"""
import json, re, os, html, sys, hashlib

# Self-contained: the source lives in this repo, and the output root can be
# overridden so the drift guard can regenerate into a scratch directory.
ROOT = os.environ.get('PORTFOLIO_ROOT', '/Users/macbookpro/project/portfolio')
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.environ.get('PORTFOLIO_SRC', os.path.join(HERE, 'index.source.html'))

src = open(SRC, encoding='utf-8').read()

# ---------------------------------------------------------------- split
parts = re.split(r'<!-- =+ ([A-Z ]+) =+ -->', src)
CHUNKS = {parts[i].strip(): parts[i + 1] for i in range(1, len(parts), 2)}
HEAD = parts[0]

# The source head chunk starts with the doctype and <html>, and runs on
# past </head> into the body preamble. Keep only what belongs in <head>.
if HEAD.lstrip().lower().startswith('<!doctype'):
    HEAD = HEAD[HEAD.index('<!DOCTYPE') + len('<!DOCTYPE html>'):]
HEAD = HEAD[HEAD.find('<head>') + len('<head>'):]
_head_end = HEAD.find('</head>')
if _head_end == -1:
    sys.exit('no </head> in the source')
HEAD = HEAD[:_head_end]

def section(name):
    if name not in CHUNKS:
        sys.exit(f'missing section {name}')
    # The source opens <main> in EXPERIENCE and closes it in CONTACT.
    # Each generated page opens its own <main>, so strip both here.
    return CHUNKS[name].replace('<main id="main">', '').replace('</main>', '').strip()

# ---------------------------------------------------------------- head
def build_head(title, desc, page):
    h = HEAD
    base = 'https://mkwu7380.github.io/portfolio/'
    h = re.sub(r'<title>.*?</title>', f'<title>{title}</title>', h, flags=re.S)
    h = re.sub(r'(<meta name="description" content=")[^"]*(")',
               lambda m: m.group(1) + html.escape(desc, quote=True) + m.group(2),
               h, flags=re.S)
    # The home page is the directory URL, so it stays clean there.
    url = base + (page if page != 'index.html' else '')
    h = re.sub(r'(<link rel="canonical" href=")[^"]*(")',
               lambda m: m.group(1) + url + m.group(2), h, flags=re.S)
    h = re.sub(r'(<meta property="og:url" content=")[^"]*(")',
               lambda m: m.group(1) + url + m.group(2), h, flags=re.S)
    h = re.sub(r'(<meta name="twitter:title" content=")[^"]*(")',
               lambda m: m.group(1) + html.escape(title, quote=True) + m.group(2), h, flags=re.S)
    h = re.sub(r'(<meta name="twitter:description" content=")[^"]*(")',
               lambda m: m.group(1) + html.escape(desc, quote=True) + m.group(2), h, flags=re.S)
    h = re.sub(r'(<meta property="og:title" content=")[^"]*(")',
               lambda m: m.group(1) + html.escape(title, quote=True) + m.group(2),
               h, flags=re.S)
    h = re.sub(r'(<meta property="og:description" content=")[^"]*(")',
               lambda m: m.group(1) + html.escape(desc, quote=True) + m.group(2),
               h, flags=re.S)
    # The single-page source carried no canonical link, so one is added
    # per page rather than inherited.
    if 'rel="canonical"' not in h:
        h = h.replace('<meta property="og:type" content="website">',
                      '<meta property="og:type" content="website">\n'
                      '<link rel="canonical" href="' + url + '">')

    # The split-page components live in their own stylesheet.
    h = h.replace('<link rel="stylesheet" href="assets/css/style.css">',
                  f'<link rel="stylesheet" href="assets/css/style.css?v={CSS_STAMP}">\n'
                  f'<link rel="stylesheet" href="assets/css/extensions.css?v={CSS_STAMP}">\n'
                  f'<link rel="stylesheet" href="assets/css/glass.css?v={CSS_STAMP}">')
    # A boot panel painted before the first frame, so the incoming page
    # never flashes before the transition sheet takes over. HEAD has
    # already been trimmed of its own </head>, so the script is appended.
    return h + '\n' + BOOT

BOOT = '''<script>
/* Paints a flat paper panel before the first frame when a transition is
   incoming, so the new page never flashes underneath the sheet. The class
   goes on the root element because this runs before the body exists. */
(function () {
  try {
    if (!sessionStorage.getItem('mk-pt')) return;
    sessionStorage.removeItem('mk-pt');
    window.__ptArrive = true;
    document.documentElement.classList.add('pt-boot');
  } catch (e) {}
})();
</script>'''

# ---------------------------------------------------------------- nav
NAV = """<!-- =+ NAV =+ -->
  <nav class="nav" id="nav">
    <div class="nav-inner">
      <a href="index.html" class="brand" aria-label="Michael Chun Kin Wu — home">
        <span class="brand-name">Michael Chun Kin Wu</span>
      </a>
      <div class="nav-links" id="navLinks">
        <a href="index.html" data-nav="home"><svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M3 9.2 10 3l7 6.2V17h-4.6v-4.6H7.6V17H3z"/></svg>Home</a>
        <a href="work.html" data-nav="work"><svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M3 6.5h14V16H3zM7.2 6.5V4h5.6v2.5M3 11h14"/></svg>Work</a>
        <a href="about.html" data-nav="about"><svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M10 9.4a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM3.6 17c.7-3.3 3.2-5 6.4-5s5.7 1.7 6.4 5"/></svg>About</a>
        <a href="contact.html" data-nav="contact"><svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M3 4.5h14v9.6H9.2L5.6 17v-2.9H3z"/></svg>Contact</a>
        <button class="nav-search" id="navSearch" type="button" aria-label="Search projects and pages">
          <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="7" cy="7" r="4.6"/><path d="M10.6 10.6 14 14"/></svg>
          <span class="nav-search-text">Search</span>
          <kbd class="nav-search-hint" id="navSearchHint">⌘K</kbd>
        </button>
      </div>
      <a href="cv/Michael-Chun-Kin-Wu-CV.pdf" class="nav-cta" download>CV.pdf</a>
      <button class="nav-toggle" id="navToggle" aria-label="Menu" aria-expanded="false" aria-controls="navLinks">
        <span></span><span></span><span></span>
      </button>
    </div>
  </nav>"""

FOOTER = """<!-- =+ FOOTER =+ -->
  <footer class="footer">
    <div class="wrap footer-inner">
      <p>© <span class="year">2026</span> Michael Chun Kin Wu · Hong Kong Permanent Resident · No visa sponsorship required</p>
      <p class="footer-pages">
        <a href="index.html">Home</a>
        <a href="work.html">Work</a>
        <a href="about.html">About</a>
        <a href="contact.html">Contact</a>
        <a href="cv/Michael-Chun-Kin-Wu-CV.pdf" download>CV</a>
      </p>
      <p>Built with plain HTML, CSS and JS · Earth and walker drawn with Three.js</p>
    </div>
  </footer>"""

# ---------------------------------------------------------------- hero
HERO = section('HERO')

# ---------------------------------------------------------------- data
# The career spine and the project catalogue are read from the canonical
# JSON, so the home page's CV facts cannot drift from the tree data.
DATA = os.path.join(os.path.abspath(os.path.join(HERE, '..', '..')), 'assets', 'js', 'data')
TREE = json.load(open(os.path.join(DATA, 'branch-tree.json'), encoding='utf-8'))
CATALOGUE = json.load(open(os.path.join(DATA, 'projects.json'), encoding='utf-8'))
# Every project count in the copy comes from the catalogue, so adding or
# removing a project never leaves a stale number on a page.
N_PROJ = len(CATALOGUE)
_WORDS = ('zero one two three four five six seven eight nine ten eleven twelve '
          'thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty').split()
N_WORD = _WORDS[N_PROJ].capitalize() if N_PROJ < len(_WORDS) else str(N_PROJ)
# Ids are permanent (work.html#p-XX links).
CAT_BY_ID = {p['i']: p for p in CATALOGUE}

KIND_LABEL = {
    'education': 'Education',
    'role': 'Role',
    'personal': 'Personal project',
    'ownwork': 'Own work',
}


def e(text):
    """Escape a data string for HTML text content."""
    return html.escape(str(text), quote=False)


# In the CV, but MK does not want it on the site.
OFF_SITE = {'AI Operations Assistant Platform'}


def career_spine():
    """The CV, rendered from branch-tree.json.

    This is the About page's career section: every
    stage, every CV bullet and every project link, in plain HTML.
    """
    stages = []
    # Own projects that began during a job are still own projects: only the
    # stages the CV names keep theirs, the rest go under one own-work heading.
    own = next(s['id'] for s in TREE['stages'] if s['kind'] == 'ownwork')
    named = {s['id'] for s in TREE['stages'] if s['kind'] == 'personal'}

    def home_of(node):
        return node['stage'] if node['stage'] in named else own

    # Jobs come first, then study, then personal work; newest first in each.
    rank = {'role': 0, 'education': 1}
    for s in sorted(reversed(TREE['stages']), key=lambda s: rank.get(s['kind'], 2)):
        if s['role'] in OFF_SITE:
            continue
        projects = [nde for nde in TREE['nodes'] if home_of(nde) == s['id']]
        bullets = s.get('bullets') or []
        skills = s.get('skills') or []

        parts = ['<article class="spine-stage" data-stage="%s">' % e(s['id'])]
        meta = [e(m) for m in (s.get('period'), KIND_LABEL.get(s['kind'], s['kind'])) if m]
        parts.append('<p class="spine-head">%s</p>' % '<br>'.join(meta))
        parts.append('<div class="spine-body"><h3>%s</h3>' % e('My own apps and projects' if s['kind'] == 'ownwork' else s['role']))
        if bullets:
            parts.append('<ul class="spine-list">' +
                         ''.join('<li>%s</li>' % e(b) for b in bullets) + '</ul>')
        if skills:
            parts.append('<p class="tags">' +
                         ''.join('<span>%s</span>' % e(k) for k in skills) + '</p>')
        if projects:
            rows = []
            for nde in projects:
                cat = CAT_BY_ID.get(nde['i'], {})
                rows.append(
                    '<li><a href="work.html#p-%s">%s</a></li>'
                    % (e(nde['i']), e(cat.get('t') or nde.get('l') or '')))
            parts.append('<ul class="spine-projects">' + ''.join(rows) + '</ul>')
        parts.append('</div></article>')
        stages.append(''.join(parts))
    return '\n'.join(stages)


# ---------------------------------------------------------------- panels
# One panel per job or project: the words on the left, something to try on the
# right (assets/js/play.js). Job bullets come from the CV through
# branch-tree.json; project text comes from projects.json.
ROLES = {s['role']: s for s in TREE['stages'] if s['kind'] == 'role'}

NOT_THEIRS = "My own small model of the idea. None of the company's code, screens or data is in it."


def switch(label, on=False):
    return ('<label class="switch"><input type="checkbox" role="switch"%s><i aria-hidden="true"></i>%s</label>'
            % (' checked' if on else '', label))


def demo(kind, body, say, note='', cls=''):
    return ('<div class="demo %s" data-demo="%s">%s<p class="demo-say" aria-live="polite">%s</p>%s</div>'
            % (cls, kind, body, say, '<p class="demo-note">%s</p>' % note if note else ''))


DEMO_SIGNIN = demo('signin', """
  <div class="mini">
    <div class="mini-app">
      <div class="scr scr-out"><b>Sign in</b><button type="button" class="btn" data-go="smart">Use my digital ID</button></div>
      <div class="scr scr-swap"><b>Signing in</b><ol class="swap"><li>Code received</li><li>Code traded for a token</li><li>Token locked away</li></ol></div>
      <div class="scr scr-in">
        <div class="half"><span>Web page, React</span><div class="count"><button type="button" data-add="-1" aria-label="One less">&minus;</button><b class="web-n">1</b><button type="button" data-add="1" aria-label="One more">+</button></div><button type="button" class="btn" data-go="send">Send to the app</button></div>
        <div class="wire" aria-hidden="true"></div>
        <div class="half half-native"><span>Native app, Swift</span><b class="native-n">0</b><button type="button" class="text-btn" data-go="reset">Sign out</button></div>
      </div>
    </div>
    <div class="mini-app mini-smart"><b>Identity app</b><p>Let the first app know who you are?</p><button type="button" class="btn" data-go="approve">Approve</button></div>
  </div>""", 'Press the button in the phone to start.', NOT_THEIRS, 'demo-signin').replace('data-demo="signin"', 'data-demo="signin" data-step="out"')

DEMO_RACE = demo('race', """
  <p class="race-sum"><span>Balance</span><b class="race-total">1,000</b></p>
  <div class="race-lanes"><div class="race-lane"><b>Payment A, 100</b><ol></ol></div><div class="race-lane"><b>Payment B, 100</b><ol></ol></div></div>
  <div class="demo-row"><button type="button" class="btn">Send both at once</button>%s</div>""" % switch('Lock'),
    'Two payments of 100 leave the same account together. It should end on 800.', NOT_THEIRS, 'demo-race')

DEMO_CACHE = demo('cache', """
  <div class="mini"><div class="mini-app"><div class="scr"><b>My list</b><ul class="rows" aria-hidden="true"><li></li><li></li><li></li><li></li><li></li></ul></div></div></div>
  <div class="demo-row"><button type="button" class="btn">Open the list</button>%s<button type="button" class="text-btn" data-go="forget">Delete the copy</button></div>""" % switch('No signal'),
    'Open the list once and watch how long it takes. Then open it again.', NOT_THEIRS, 'demo-cache')

DEMO_APPROVE = demo('approve', """
  <div class="deck"></div>
  <div class="demo-row"><button type="button" class="btn btn-ghost" data-go="no">Skip</button><button type="button" class="btn" data-go="yes">Approve</button></div>""",
    'Swipe right to approve, left to skip.', 'These jobs are made up.', 'demo-approve')

DEMO_RENDER = demo('render', """
  <canvas width="528" height="528" role="img" aria-label="A picture made of dots"></canvas>
  <ol class="pipe"><li>Fill in the prompt</li><li>Paint it at home</li><li>Check it</li><li>Send it</li></ol>
  <div class="demo-row"><label class="pick">Draw a <select><option value="cat">cat</option><option value="peak">mountain</option><option value="wave">sea</option></select></label><button type="button" class="btn">Make it</button>%s</div>""" % switch('Home machine', True),
    'Pick a picture and make it. Then switch the home machine off and try again.',
    'Your browser draws this picture. The real pipeline uses Qwen Image.', 'demo-render')


DEMO_GATE = demo('gate', """
  <div class="gate"><span class="gate-from">My phone</span><span class="gate-door">Who is it?</span><span class="gate-mac">My Mac</span><i aria-hidden="true"></i></div>
  <div class="gate-asks">
    <button type="button" class="btn btn-ghost" data-ask="phone">I approve a job</button>
    <button type="button" class="btn btn-ghost" data-ask="stranger">A stranger opens the app</button>
    <button type="button" class="btn btn-ghost" data-ask="pc">My PC asks a question</button>
    <button type="button" class="btn btn-ghost" data-ask="shell">My PC asks for a terminal</button>
  </div>""", 'Pick a request and see if it reaches the Mac.', 'The rules are the real ones. Nothing is sent from this page.', 'demo-gate')


def _radios(name, legend, opts):
    return '<fieldset class="api-set"><legend>%s</legend>%s</fieldset>' % (legend, ''.join(
        '<label class="fit-opt"><input type="radio" name="%s" value="%s"%s><span>%s</span></label>'
        % (name, v, ' checked' if k == 0 else '', t) for k, (v, t) in enumerate(opts)))


DEMO_ACCESS = demo('access', _radios('api-who', 'Who is asking?', [
    ('student', 'Student'), ('teacher', 'Teacher'), ('admin', 'Admin'), ('none', 'Not signed in')])
    + _radios('api-what', 'What do they want?', [
        ('list', 'See the courses'), ('create', 'Create a course'), ('grades', "See a classmate's grades")])
    + '<p class="api-out"><span class="api-path"></span><b class="api-code"></b></p>',
    '', 'The answers follow the permission rules in the project. No server is called.', 'demo-access')


def phone(name, island, screens):
    imgs = ''.join('<img src="assets/img/apps/%s.webp" width="660" height="1434" alt="%s" draggable="false"%s>'
                   % (f, html.escape(alt, quote=True), '' if k == 0 else ' loading="lazy"')
                   for k, (f, _t, alt) in enumerate(screens))
    tabs = ''.join('<button type="button" aria-pressed="%s">%s</button>' % ('true' if k == 0 else 'false', t)
                   for k, (_f, t, _a) in enumerate(screens))
    return ('<div class="phone-set" data-demo="phone"><div class="phone%s"><div class="phone-screen"><div class="phone-strip">%s</div></div></div>'
            '<div class="phone-tabs" role="group" aria-label="%s screens">%s</div></div>'
            % (' phone-island' if island else '', imgs, name, tabs))


PHONES = {
    '01': phone('StepFlow', True, [
        ('stepflow-rings', 'Today', 'StepFlow: five rings for cadence, stability, speed, symmetry and balance around a gait score'),
        ('stepflow-score', 'Score', 'StepFlow: a gait health score out of 100'),
        ('stepflow-report', 'Doctor report', 'StepFlow: a report for a doctor, with an export to PDF button'),
        ('stepflow-share', 'Family', 'StepFlow: sharing a seven-day summary with a caregiver')]),
    '20': phone('TripFlow', False, [
        ('tripflow-day', 'One day', 'TripFlow: one day in Tokyo, a route map above a timeline of stops'),
        ('tripflow-trips', 'Trips', 'TripFlow: a list of trips, each with its map'),
        ('tripflow-plan', 'Plan', 'TripFlow: a three-day Tokyo plan with the weather for each day'),
        ('tripflow-map', 'Map', 'TripFlow: every stop of the trip on one map')]),
}

# (id, name, role title in the CV, place and role, one-line summary, what to try, demo)
JOBS = [
    ('octopus', 'Octopus', 'Software Developer, Octopus Cards Limited (Appnovation Secondment)',
     'Software developer, on secondment from Appnovation',
     'I built native iPhone features for the Octopus app, the iAM Smart sign-in, and the bridge that lets React pages talk to Swift.',
     DEMO_SIGNIN),
    ('hang-seng', 'Hang Seng Bank', 'Software Developer, Hang Seng Bank (GreenTomato Secondment)',
     'Software developer, on secondment from GreenTomato',
     'I built the iOS proof of concept from scratch in SwiftUI, took unit tests to 85% coverage, and shipped three major releases on schedule. I also fixed race conditions in cloud workflows, and this is what one looks like.',
     DEMO_RACE),
    ('greentomato', 'GreenTomato', 'iOS Developer, GreenTomato',
     'iOS developer',
     'I built an enterprise iPhone app in UIKit that reads from REST APIs and keeps a saved copy, so pages open fast.',
     DEMO_CACHE),
]
OWN_DEMO = {**PHONES, '21': DEMO_GATE, '02': DEMO_APPROVE, '05': DEMO_RENDER, '09': DEMO_ACCESS}
# The big name on the panel; the catalogue title is longer.
SHORT = {'01': 'StepFlow', '20': 'TripFlow', '21': 'Telegram app', '02': 'Job pipeline', '05': 'Image pipeline', '09': 'Campus API'}


def system(name, credit, layers):
    """The whole product in layers, MK's parts in black, the rest outlined.

    layers: (heading, [(mine, part, what to say about it)]). Only what the CV
    says: a part that is not MK's says whose it is and nothing about its inside.
    """
    rows = ''.join('<li><p>%s</p><div>%s</div></li>' % (head, ''.join(
        '<button type="button" aria-pressed="false"%s data-say="%s">%s</button>'
        % (' class="mine"' if mine else '', html.escape(say, quote=True), part)
        for mine, part, say in parts)) for head, parts in layers)
    return ('<section class="system" data-demo="system" aria-label="The whole %s system">'
            '<div class="system-head"><h4>The whole system</h4>'
            '<p class="system-key"><span class="mine">I worked on this</span><span>Other teams</span></p></div>'
            '<ol>%s</ol><p class="demo-say" aria-live="polite">Press a part to see who did what.</p>'
            '<p class="demo-note">%s</p></section>' % (name, rows, credit))


SYSTEMS = {
    'octopus': system('Octopus app', 'A simple map, drawn from my CV. <a href="https://apps.apple.com/hk/app/id1114430602" target="_blank" rel="noopener">See the app on the App Store</a>', [
        ('The apps', [
            (True, 'iPhone app', 'I designed and built native features in Swift.'),
            (False, 'Android app', 'The Android team built this one in Kotlin. We agreed the logic and the design together, so both apps behave the same.')]),
        ('Inside the app', [
            (True, 'Web pages', 'I built React pages that open inside the app.'),
            (True, 'Bridge', 'I designed the link between web pages and Swift. It carries data, deep links and navigation safely.')]),
        ('Signing in', [
            (True, 'iAM Smart sign&#8209;in', 'I added iAM Smart to the iPhone app: the jump between the two apps, the code exchange, and the token kept in the Keychain.'),
            (False, 'iAM Smart app', "The government's own app. It proves who the person is.")]),
        ('Behind it', [
            (False, 'Services and APIs', 'Node.js services and REST APIs feed the web pages. My pages call them.')]),
    ]),
    'hang-seng': system('Hang Seng app', 'A simple map, drawn from my CV.', [
        ('The apps', [
            (True, 'iPhone app', 'I started the iPhone proof of concept from nothing in SwiftUI, following the bank\'s design guidelines.'),
            (False, 'Android app', 'The Android team built this one in Kotlin. We planned three major releases together, and all three shipped on time.')]),
        ('Before release', [
            (True, 'Tests', 'I wrote the unit tests, up to 85% coverage, and made the screen tests stronger.'),
            (True, 'Build line', 'I made the iPhone build and release simpler with Jenkins.')]),
        ('In the cloud', [
            (True, 'Workflow fixes', 'I fixed race conditions, deadlocks and thread safety problems in workflows that run in the cloud.')]),
        ('Behind it', [
            (False, "The bank's systems", 'Run by the bank. I did not work on these.')]),
    ]),
}


def panel(pid, name, when, lede, bullets, skills, right, more='', link='', below=''):
    return f"""<article class="play-panel" id="{pid}">
  <div class="play-text">
    <h3>{e(name)}</h3>
    <p class="when">{e(when)}</p>
    <p>{e(lede)}</p>
    {link}
    <details><summary>{more}</summary>
      <ul>{''.join('<li>%s</li>' % e(b) for b in bullets)}</ul>
      <p class="tags">{''.join('<span>%s</span>' % e(k) for k in skills)}</p>
    </details>
  </div>
  <div class="play-try">{right}</div>
  {below}
</article>"""


def job_panel(job):
    pid, name, role, title, lede, right = job
    s = ROLES[role]
    return panel(pid, name, '%s, %s' % (title, s['period'].replace(' - ', ' to ')), lede,
                 s['bullets'], s['skills'], right, 'Everything I did there',
                 below=SYSTEMS.get(pid, ''))


def own_panel(p):
    link = ''
    if p.get('store'):
        link = ('<p><a class="btn" href="%s" target="_blank" rel="noopener">Get it on the App Store</a></p>'
                % html.escape(p['store'], quote=True))
    return panel('p-' + p['i'], SHORT[p['i']], p['tag'].replace(' · ', ', '), p['l'], p['b'], p['g'],
                 OWN_DEMO[p['i']], 'How it is built', link)


def stage(groups):
    """groups: (heading, [(id, name, panel html)])"""
    names = ''.join('<div><p>%s</p>%s</div>' % (head, ''.join('<a href="#%s">%s</a>' % (i, e(n)) for i, n, _ in items))
                    for head, items in groups)
    panels = '\n'.join(h for _, items in groups for _, _, h in items)
    return ('<div class="play" data-play><nav class="play-names" aria-label="Choose what to look at">%s</nav>\n'
            '<div class="play-panels">\n%s\n</div></div>' % (names, panels))


JOB_ITEMS = [(j[0], j[1], job_panel(j)) for j in JOBS]
OWN_ITEMS = [('p-' + p['i'], SHORT[p['i']], own_panel(p)) for p in CATALOGUE]

# ------------------------------------------------------------- cache stamp
# The stamp is a hash of every script under assets/js. It goes on the main.js
# tag and main.js passes it to each module it imports, so changing any file
# invalidates the whole bundle at once. Without it a browser could keep
# walk.js from an earlier deploy while running a fresh main.js.
def _js_stamp():
    h = hashlib.sha1()
    # Always hash the repo's own scripts, never the output root: the drift
    # guard generates into a scratch directory that has no assets/js, and a
    # stamp that depended on ROOT would differ on every single drift check.
    repo = os.path.dirname(os.path.dirname(HERE))
    js_dir = os.path.join(repo, 'assets', 'js')
    for dirpath, _dirnames, names in os.walk(js_dir):
        for name in sorted(n for n in names if n.endswith('.js')):
            path = os.path.join(dirpath, name)
            # Relative to the repo, never to ROOT: the drift guard points
            # ROOT at a scratch dir, and a path-relative stamp would differ
            # between the two runs while the code was identical.
            h.update(os.path.relpath(path, repo).encode())
            with open(path, 'rb') as fh:
                h.update(fh.read())
    return h.hexdigest()[:10]


JS_STAMP = _js_stamp()


def _css_stamp():
    # Same idea for the stylesheets: a palette or type change must never meet
    # a cached copy of the old CSS (Pages serves max-age=600).
    h = hashlib.sha1()
    css_dir = os.path.join(os.path.dirname(os.path.dirname(HERE)), 'assets', 'css')
    for name in sorted(n for n in os.listdir(css_dir) if n.endswith('.css')):
        h.update(name.encode())
        with open(os.path.join(css_dir, name), 'rb') as fh:
            h.update(fh.read())
    return h.hexdigest()[:10]


CSS_STAMP = _css_stamp()

# Local SVG artwork carries the site palette, so a palette change must reach
# readers too: each <img src="assets/img/*.svg"> gets a hash of its own file.
SVG_RE = re.compile(r'src="(assets/img/[\w.-]+\.svg)"')


def _svg_stamped(m):
    path = os.path.join(os.path.dirname(os.path.dirname(HERE)), m.group(1))
    with open(path, 'rb') as fh:
        return f'src="{m.group(1)}?v={hashlib.sha1(fh.read()).hexdigest()[:10]}"'


# ---------------------------------------------------------------- shared
KICKER_RE = re.compile(r'\n?[ \t]*<(p|div) class="kicker">.*?</\1>', re.S)


def page(name, title, desc, body, extra_js='', lang='en'):
    # Sections open on their <h2>. Label lines above headings (and their
    # "01 / Career" numbering) repeat what the heading says, so they are
    # stripped here once rather than chunk by chunk.
    body = KICKER_RE.sub('', body)
    body = SVG_RE.sub(_svg_stamped, body)
    head = build_head(title, desc, name)
    scripts = f'\n    <script type="module" src="assets/js/main.js?v={JS_STAMP}"></script>'
    if extra_js:
        scripts += '\n    ' + extra_js
    return f"""<!DOCTYPE html>
<html lang="{lang}">
<head>
{head}
</head>
  <body data-page="{name.rsplit('.', 1)[0]}">
    <a class="skip-link" href="#main">Skip to content</a>
{NAV}
    <main id="main">
{body}
    </main>
{FOOTER}
{scripts}
  </body>
</html>
"""


# ================================================================ HOME
def build_home():
    apps = '\n'.join(f"""<article class="app" id="{SHORT[i].lower()}">
            {PHONES[i]}
            <h3>{SHORT[i]}</h3>
            <p>{line}</p>
            <p><a class="btn" href="{html.escape(CAT_BY_ID[i]['store'], quote=True)}" target="_blank" rel="noopener">Get {SHORT[i]}</a></p>
          </article>""" for i, line in (
        ('01', 'Scores how you walk, from your iPhone and Apple Watch.'),
        ('20', 'Plans where you go, day by day, on one map.')))

    body = f"""
      <!-- =+ WALK =+ -->
      <!-- One stop per career step. Scrolling walks the dot person round the
           Earth (assets/js/walk.js). Without JS or WebGL the same stops read
           as a plain list. -->
      <div class="hero walk walk-home" id="career" data-walk="home">
        <div class="walk-stage">
          <canvas role="img" aria-label="A person made of dots walking on an Earth made of dots"></canvas>
          <p class="walk-gait" aria-hidden="true">Standing</p>
        </div>
        <section class="stop" id="top"><div class="stop-text on">
          <h1>Michael Wu</h1>
          <p>I have built iPhone apps for Octopus, Hang Seng Bank and GreenTomato in Hong Kong. Scroll to walk through the work, or drag the Earth.</p>
          <p><a href="#jobs">Try what I built</a><a href="cv/Michael-Chun-Kin-Wu-CV.pdf" download>Download CV</a></p>
        </div></section>
        <section class="stop"><div class="stop-text">
          <h2>York and London</h2>
          <p class="when">2018 to 2022</p>
          <p>Computer Science at York, then a master's in project management, finance and risk at City, University of London.</p>
        </div></section>
        <section class="stop"><div class="stop-text">
          <h2>GreenTomato</h2>
          <p class="when">iOS developer, April to August 2023</p>
          <p>An enterprise iPhone app in UIKit, with REST APIs and data caching.</p>
          <p><a href="work.html#greentomato">Try the idea</a></p>
        </div></section>
        <section class="stop"><div class="stop-text">
          <h2>Hang Seng Bank</h2>
          <p class="when">Software developer, August 2023 to September 2024</p>
          <p>Built the iOS proof of concept from scratch in SwiftUI, with unit tests covering 85% of the code. Three major releases, all on schedule.</p>
          <p><a href="work.html#hang-seng">Try the idea</a></p>
        </div></section>
        <section class="stop"><div class="stop-text">
          <h2>Octopus</h2>
          <p class="when">Software developer, September 2024 to June 2026</p>
          <p>Native features for the Octopus app, iAM Smart sign-in, and the bridge that runs React pages inside it.</p>
          <p><a href="work.html#octopus">Try the idea</a></p>
        </div></section>
        <section class="stop"><div class="stop-text">
          <h2>My own apps</h2>
          <p class="when">StepFlow and TripFlow, both on the App Store</p>
          <p>One scores how you walk. The other plans where you go.</p>
          <p><a href="{CAT_BY_ID['01']['store']}" target="_blank" rel="noopener">Get StepFlow</a><a href="{CAT_BY_ID['20']['store']}" target="_blank" rel="noopener">Get TripFlow</a></p>
        </div></section>
      </div>

      <!-- =+ JOBS =+ -->
      <section class="section section-alt" id="jobs">
        <div class="wrap">
          <header class="sec-head">
            <h2 class="sec-title">Three jobs, one problem from each</h2>
            <p class="sec-sub">Pick a company and play with something I had to solve there.</p>
          </header>
          {stage([('At work', JOB_ITEMS)])}
        </div>
      </section>

      <!-- =+ APPS =+ -->
      <section class="section" id="apps">
        <div class="wrap">
          <header class="sec-head">
            <h2 class="sec-title">Two apps of my own</h2>
            <p class="sec-sub">Both are on the App Store. Swipe the phones.</p>
          </header>
          <div class="apps">
          {apps}
          </div>
          <p class="section-foot"><a class="inline-link" href="work.html">See all the work <span class="arr">→</span></a></p>
        </div>
      </section>

      <!-- =+ CTA =+ -->
      <section class="cta-band">
        <div class="wrap cta-inner">
          <div class="cta-copy">
            <h2 class="cta-title">Looking for a native iOS or web engineer in Hong Kong?</h2>
            <p class="cta-text">I am open to Senior and Staff roles, with a preference for Mobile Core and Account &amp; Risk work. I read every message that comes in.</p>
          </div>
          <div class="cta-actions">
            <a class="btn" href="contact.html">Get in touch</a>
            <a class="btn btn-ghost" href="cv/Michael-Chun-Kin-Wu-CV.pdf" download>Download CV</a>
          </div>
        </div>
      </section>"""
    return page('index.html', 'Michael Chun Kin Wu — Software Engineer',
                'Michael Chun Kin Wu is a software engineer in Hong Kong who has built iPhone apps for Octopus, Hang Seng Bank and GreenTomato, plus StepFlow and TripFlow on the App Store.',
                body)

# ================================================================ WORK
def build_work():
    body = f"""      <!-- =+ PAGE HEAD =+ -->
      <section class="page-head walk walk-work" data-walk="work">
        <div class="walk-stage"><canvas role="img" aria-label="A person made of dots walking on an Earth made of dots"></canvas></div>
        <div class="wrap">
          <h1 class="page-title">Work you can try</h1>
          <p class="page-lede">Three jobs in payments, banking and client apps, two iPhone apps on the App Store, and what I build for myself. Pick a name and play with it.</p>
        </div>
      </section>

      <!-- =+ STAGE =+ -->
      <section class="section section-alt" id="work">
        <div class="wrap">
          {stage([('At work', JOB_ITEMS), ('My apps', OWN_ITEMS[:2]), ('For myself', OWN_ITEMS[2:])])}
        </div>
      </section>

      <!-- =+ CTA =+ -->
      <section class="cta-band">
        <div class="wrap cta-inner">
          <div class="cta-copy">
            <h2 class="cta-title">Want the detail behind one of these?</h2>
            <p class="cta-text">The CV carries dates, scope and outcomes for every role. It is three pages and reads in five minutes.</p>
          </div>
          <div class="cta-actions">
            <a class="btn" href="contact.html">Get in touch</a>
            <a class="btn btn-ghost" href="cv/Michael-Chun-Kin-Wu-CV.pdf" download>Download CV</a>
          </div>
        </div>
      </section>"""
    return page('work.html', 'Work — Michael Chun Kin Wu, Software Engineer',
                'Work at Octopus, Hang Seng Bank and GreenTomato, two iPhone apps on the App Store, and automation projects, each with something to try.',
                body)

# ================================================================ ABOUT
def build_about():
    stack = section('STACK')
    edu = section('EDUCATION')

    career = f"""
      <!-- =+ CAREER =+ -->
      <section class="section" id="career">
        <div class="wrap">
          <div class="sec-head">
            <h2>The whole path</h2>
            <p class="sec-sub">Jobs first, then study, then what I build for myself.</p>
          </div>
          <div class="spine">
{career_spine()}
          </div>
        </div>
      </section>"""

    body = f"""      <!-- =+ PAGE HEAD =+ -->
      <section class="page-head walk walk-about" data-walk="about">
        <div class="walk-stage"><canvas role="img" aria-label="A person made of dots standing on an Earth made of dots"></canvas></div>
        <div class="wrap">
          <p class="kicker">About</p>
          <h1 class="page-title">Engineer first, iOS and web second</h1>
          <p class="page-lede">Three years building for Octopus, Hang Seng Bank and GreenTomato in Hong Kong. Here is the whole path and the tools I use.</p>
        </div>
      </section>

{career}

{stack}

{edu}

      <!-- =+ CTA =+ -->
      <section class="cta-band">
        <div class="wrap cta-inner">
          <div class="cta-copy">
            <h2 class="cta-title">Want the dates and the detail?</h2>
            <p class="cta-text">The CV covers every role with scope and outcomes, three pages long.</p>
          </div>
          <div class="cta-actions">
            <a class="btn" href="contact.html">Get in touch</a>
            <a class="btn btn-ghost" href="cv/Michael-Chun-Kin-Wu-CV.pdf" download>Download CV</a>
          </div>
        </div>
      </section>"""
    return page('about.html', 'About — Michael Chun Kin Wu, Software Engineer',
                'Experience at Octopus, Hang Seng Bank and GreenTomato, engineering stack and education — from Michael Chun Kin Wu, a software engineer in Hong Kong.',
                body)

# ================================================================ CONTACT
def build_contact():
    # The source CONTACT chunk runs to the end of the old document and
    # carries its own </main>, footer, script and closing tags. Cut the
    # raw chunk at the old </main> and keep only the contact section.
    raw = CHUNKS['CONTACT']
    contact = raw.split('</main>')[0].replace('<main id="main">', '').rstrip()
    assert '<footer' not in contact, 'contact still carries a footer'
    assert '</body>' not in contact, 'contact still carries closing tags'

    # Each contact card becomes a container with the link inside it and a
    # separate copy button. The link still works without JavaScript, and
    # the button is a real control that can be focused and activated by
    # keyboard without triggering a mailto or a tel: call.
    def copy_value_for(href, body):
        # The copy value is derived from the card itself rather than
        # hardcoded, so it can never drift from the link it belongs to.
        if href.startswith('mailto:'):
            return href[len('mailto:'):]
        if href.startswith('tel:'):
            # Copy the readable form shown on the card.
            m = re.search(r'class="contact-value">(.*?)</span>', body, re.S)
            return html.unescape(re.sub(r'\s+', ' ', m.group(1))).strip() if m else href[4:]
        if href.startswith('http'):
            return href
        return None

    def restructure(match):
        head, body = match.group(1), match.group(2)
        href = re.search(r'href="([^"]*)"', head).group(1)
        value = copy_value_for(href, body)
        # The arrow becomes the copy affordance label.
        body = body.replace('<span class="contact-arrow">\u2197</span>', '')
        inner = '        ' + body.strip()
        copy_btn = ''
        if value:
            copy_btn = ('\n        <button type="button" class="contact-copy" '
                        'data-copy="%s" data-copy-label aria-label="Copy %s">Copy</button>'
                        % (html.escape(value, quote=True), html.escape(value, quote=True)))
        return ('\n      <div class="contact-card reveal">\n'
                '        <a class="contact-link" %s>%s</a>%s\n'
                '      </div>' % (head.strip(), inner, copy_btn))

    contact = re.sub(
        r'\n\s*<a class="contact-card reveal"([^>]*)>(.*?)</a>',
        restructure, contact, flags=re.S)
    # Section heading: the page head already says "Contact", so this one
    # names the section instead of repeating it.
    contact = contact.replace('<div class="kicker">06 / Contact</div>',
                              '<div class="kicker">Direct</div>')
    contact = contact.replace('<div class="kicker">Contact</div>',
                              '<div class="kicker">Direct</div>')
    body = f"""      <!-- =+ PAGE HEAD =+ -->
      <section class="page-head walk walk-contact" data-walk="contact">
        <div class="walk-stage"><canvas role="img" aria-label="A person made of dots standing at night in front of the Hong Kong skyline"></canvas></div>
        <div class="wrap">
          <p class="kicker">Contact</p>
          <h1 class="page-title">Let us talk</h1>
          <p class="page-lede">Open to Senior and Staff native iOS or web roles in Hong Kong, with a preference for Mobile Core and Account &amp; Risk work. No sponsorship required.</p>
        </div>
      </section>

{contact}

      <!-- =+ LOOKING FOR =+ -->
      <section class="section" id="looking-for">
        <div class="wrap">
          <header class="sec-head">
            <p class="kicker">What I am looking for</p>
            <h2 class="sec-title">The shape of the right role</h2>
          </header>
          <div class="criteria-grid">
            <div class="criteria">
              <h3>Role</h3>
              <p>Senior or Staff engineer. Mobile Core, Account &amp; Risk, or platform work where mobile meets backend systems.</p>
            </div>
            <div class="criteria">
              <h3>Location</h3>
              <p>Hong Kong, hybrid or on-site. I do not need visa sponsorship.</p>
            </div>
            <div class="criteria">
              <h3>Team</h3>
              <p>An engineering team that ships to production and reviews code properly.</p>
            </div>
            <div class="criteria">
              <h3>Scope</h3>
              <p>Ownership of a real surface, whether a client, a service or a shipped app, not a slice of a roadmap.</p>
            </div>
          </div>
        </div>
      </section>


      <!-- =+ ROLE CONDITION =+ -->
      <section class="section" id="fit">
        <div class="wrap">
          <header class="sec-head">
            <p class="kicker">Before you write</p>
            <h2 class="sec-title">Is this the right role?</h2>
            <p class="sec-sub">
              Three checks that decide whether a conversation is worth having.
              Answer honestly. The point is to rule each other out early, not to
              talk you into it.
            </p>
          </header>

          <form class="fit-form" id="fitForm" novalidate>
            <fieldset class="fit-group">
              <legend>1. Does the role own production code?</legend>
              <p class="fit-hint">Senior or Staff level, with real systems behind it, not a research spike.</p>
              <div class="fit-options" role="radiogroup" aria-label="Does the role own production code?">
                <label class="fit-opt"><input type="radio" name="q1" value="yes"><span>Yes</span></label>
                <label class="fit-opt"><input type="radio" name="q1" value="unsure"><span>Not sure</span></label>
                <label class="fit-opt"><input type="radio" name="q1" value="no"><span>No</span></label>
              </div>
            </fieldset>

            <fieldset class="fit-group">
              <legend>2. Is the team in Hong Kong?</legend>
              <p class="fit-hint">I hold Hong Kong permanent residency and need no sponsorship for a local role.</p>
              <div class="fit-options" role="radiogroup" aria-label="Is the team in Hong Kong?">
                <label class="fit-opt"><input type="radio" name="q2" value="yes"><span>Yes</span></label>
                <label class="fit-opt"><input type="radio" name="q2" value="hybrid"><span>Hybrid</span></label>
                <label class="fit-opt"><input type="radio" name="q2" value="no"><span>Elsewhere</span></label>
              </div>
            </fieldset>

            <fieldset class="fit-group">
              <legend>3. Is mobile part of the surface?</legend>
              <p class="fit-hint">Native iOS or watchOS, or a backend service that a mobile client depends on.</p>
              <div class="fit-options" role="radiogroup" aria-label="Is mobile part of the surface?">
                <label class="fit-opt"><input type="radio" name="q3" value="native"><span>Native iOS</span></label>
                <label class="fit-opt"><input type="radio" name="q3" value="backend"><span>Backend</span></label>
                <label class="fit-opt"><input type="radio" name="q3" value="no"><span>Neither</span></label>
              </div>
            </fieldset>

            <div class="fit-outcome" id="fitOutcome" role="status" aria-live="polite">
              <p class="fit-verdict" id="fitVerdict">Answer the three questions above.</p>
              <p class="fit-note" id="fitNote">The verdict is a guideline for both of us, not a gate.</p>
            </div>

            <div class="fit-actions">
              <button type="submit" class="btn">See the verdict</button>
              <button type="button" class="btn btn-ghost" id="fitReset">Start over</button>
            </div>
          </form>
        </div>
      </section>

      <!-- =+ CTA =+ -->
      <section class="cta-band">
        <div class="wrap cta-inner">
          <div class="cta-copy">
            <h2 class="cta-title">Prefer to read first?</h2>
            <p class="cta-text">Three pages covering every role with dates, scope and outcomes.</p>
          </div>
          <div class="cta-actions">
            <a class="btn btn-ghost" href="cv/Michael-Chun-Kin-Wu-CV.pdf" download>Download CV</a>
          </div>
        </div>
      </section>"""
    return page('contact.html', 'Contact — Michael Chun Kin Wu, Software Engineer',
                'Contact Michael Chun Kin Wu — software engineer in Hong Kong, open to Senior and Staff native iOS and web roles. Email, phone, CV download.',
                body)

# ================================================================ HIRE
# For business owners who may give MK a project. In Chinese, and on purpose not
# in the menu or the sitemap: the other pages are written for employers.
MAILTO = 'mailto:wuchunkin123@gmail.com?subject=%E6%83%B3%E5%82%BE%E5%80%8B%20project'

DEMO_HIRE = demo('approve', """
  <div class="deck"></div>
  <div class="demo-row"><button type="button" class="btn btn-ghost" data-go="no">略過</button><button type="button" class="btn" data-go="yes">批准</button></div>""",
    '向右掃是批准，向左掃是略過。', '客人和價錢都是虛構的。', 'demo-approve').replace('data-demo="approve"', 'data-demo="approve" data-deck="hire"')


def build_hire():
    offers = [
        ('查詢和報價', '客人用 WhatsApp、電郵或表格查詢，系統整理好資料，寫好報價草稿。你在電話按批准才會發出。'),
        ('預約和收款', '預約、改期、提醒和核對入數紙放在同一個地方，同事不用逐個對話翻查。'),
        ('小型 iPhone app', '給客人用，或者給同事在外面用。由設計、開發到上架 App Store，由我一個人跟到底。'),
        ('接手現有系統', '修正問題、加功能，或者把兩個不相通的系統連起來。'),
    ]
    steps = [('先談半小時', '你告訴我哪一步最花時間。'), ('先報價', '寫清楚做甚麼、幾時完成、多少錢，你同意才開工。'),
             ('先試一小部分', '用你真實的工作試，合用才做下去。'), ('交付', '教會你和同事使用，程式碼和帳戶都歸你。')]
    li = lambda rows: ''.join('<li><h3>%s</h3><p>%s</p></li>' % r for r in rows)
    body = f"""      <!-- =+ PAGE HEAD =+ -->
      <section class="page-head walk walk-work" data-walk="work">
        <div class="walk-stage"><canvas role="img" aria-label="由粒子組成的人在粒子地球上行走"></canvas></div>
        <div class="wrap">
          <h1 class="page-title">重複的工作，<br>交給程式做</h1>
          <p class="page-lede">我是 Michael，香港的軟件工程師。我可以幫中小企把報價、預約和對數自動化，亦開發小型 iPhone app。</p>
        </div>
      </section>

      <!-- =+ TRY =+ -->
      <section class="section section-alt" id="try">
        <div class="wrap hire-try">
          <div>
            <h2>你只需要按批准</h2>
            <p>系統先做好準備工夫，最後決定永遠是你。試試這三個查詢。</p>
          </div>
          {DEMO_HIRE}
        </div>
      </section>

      <!-- =+ OFFER =+ -->
      <section class="section" id="offer">
        <div class="wrap">
          <div class="sec-head"><h2>我可以幫你做</h2></div>
          <ul class="hire-list">{li(offers)}</ul>
        </div>
      </section>

      <!-- =+ PROOF =+ -->
      <section class="section section-alt" id="proof">
        <div class="wrap">
          <div class="sec-head"><h2>我做過的</h2></div>
          <ul class="hire-list">
            <li><h3>八達通</h3><p>經 Appnovation 借調，參與開發八達通 iPhone app，包括智方便登入。<a href="work.html#octopus">看整個系統和我負責的部分</a></p></li>
            <li><h3>恒生銀行</h3><p>經 GreenTomato 借調，由零開始寫 iPhone 版的概念驗證，並準時推出三個主要版本。<a href="work.html#hang-seng">看整個系統和我負責的部分</a></p></li>
            <li><h3>StepFlow</h3><p>我自己的步態健康 app。<a href="https://apps.apple.com/hk/app/stepflow-step-by-step/id6758419430" target="_blank" rel="noopener">在 App Store 下載</a></p></li>
            <li><h3>TripFlow</h3><p>我自己的旅行計劃 app。<a href="https://apps.apple.com/hk/app/trip-flow/id6848973380" target="_blank" rel="noopener">在 App Store 下載</a></p></li>
          </ul>
        </div>
      </section>

      <!-- =+ STEPS =+ -->
      <section class="section" id="steps">
        <div class="wrap">
          <div class="sec-head"><h2>怎樣開始</h2></div>
          <ol class="hire-list">{li(steps)}</ol>
        </div>
      </section>

      <!-- =+ CTA =+ -->
      <section class="cta-band">
        <div class="wrap cta-inner">
          <div class="cta-copy">
            <h2 class="cta-title">哪一步最花你時間？</h2>
            <p class="cta-text">寫一兩句告訴我就可以，不用準備文件。</p>
          </div>
          <div class="cta-actions"><a class="btn" href="{MAILTO}">電郵給我</a></div>
        </div>
      </section>"""
    return page('hire.html', '中小企自動化和 iPhone app 開發 | Michael Wu',
                '香港軟件工程師，幫中小企把報價、預約和對數自動化，亦開發小型 iPhone app。先報價，後開工。',
                body, lang='zh-HK')


# ================================================================ write
OUT = {
    'index.html': build_home(),
    'work.html': build_work(),
    'about.html': build_about(),
    'contact.html': build_contact(),
    'hire.html': build_hire(),
}

for fn, content in OUT.items():
    p = os.path.join(ROOT, fn)
    open(p, 'w', encoding='utf-8').write(content)
    print(f'{fn:14} {len(content):7,} bytes')

print('\n--- checks ---')
for fn, c in OUT.items():
    print(f'{fn:14} main={c.count(chr(60) + "main id=" + chr(34) + "main" + chr(34) + chr(62))}  skip={"skip-link" in c}')
assert OUT['work.html'].count('class="play-panel"') == len(JOBS) + N_PROJ
assert OUT['index.html'].count('class="play-panel"') == len(JOBS)
for p in CATALOGUE:
    assert f'id="p-{p["i"]}"' in OUT['work.html'], f'lost project {p["t"]}'
for fn, c in OUT.items():
    assert c.count('<main id="main">') == 1, fn
    assert c.count('</main>') == 1, fn
    assert c.count('</body>') == 1, f'{fn} duplicate </body>'
    assert c.count('</html>') == 1, f'{fn} duplicate </html>'
    assert c.count('<footer') == 1, f'{fn} duplicate footer'
    assert c.count('assets/js/main.js') == 1, f'{fn} duplicate main.js'
print('one <main>, one </body>, one </html>, one footer, one main.js per page: OK')
