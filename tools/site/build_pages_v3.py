#!/usr/bin/env python3
"""Generate the four static pages of the portfolio from the single-page source.

The source file is the already-verified deployed index.html. We split it on
its section markers and re-assemble four pages, so every project card,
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
                  f'<link rel="stylesheet" href="assets/css/extensions.css?v={CSS_STAMP}">')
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
        <span class="brand-mark">MK</span>
        <span class="brand-name">Michael Chun Kin Wu</span>
      </a>
      <div class="nav-links" id="navLinks">
        <a href="index.html" data-nav="home">Home</a>
        <a href="work.html" data-nav="work">Work</a>
        <a href="about.html" data-nav="about">About</a>
        <a href="contact.html" data-nav="contact">Contact</a>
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
      <p>Built with plain HTML, CSS and JS · Globe and career tree rendered with Three.js</p>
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
# Ids are permanent (work.html#p-XX links); the number shown on a card is its
# place in the catalogue, so removing a project leaves no gap.
NUM_BY_ID = {p['i']: '%02d' % (k + 1) for k, p in enumerate(CATALOGUE)}
CAT_BY_ID = {p['i']: p for p in CATALOGUE}
PLATFORMS = json.load(open(os.path.join(DATA, 'platforms.json'), encoding='utf-8'))
PLAT_LABEL = {x['key']: x['label'] for x in PLATFORMS}

KIND_LABEL = {
    'education': 'Education',
    'role': 'Role',
    'personal': 'Personal project',
    'ownwork': 'Own work',
}


def e(text):
    """Escape a data string for HTML text content."""
    return html.escape(str(text), quote=False)


def career_spine():
    """The CV, rendered from branch-tree.json.

    This is the no-JS baseline of the home page's career section: every
    stage, every CV bullet and every project link, in plain HTML. The
    globe is the enhancement layered on top of it, not the only way to
    read the CV.
    """
    stages = []
    for n, s in enumerate(TREE['stages'], 1):
        projects = [nde for nde in TREE['nodes'] if nde.get('stage') == s['id']]
        bullets = s.get('bullets') or []
        skills = s.get('skills') or []

        parts = ['<article class="spine-stage" data-stage="%s">' % e(s['id'])]
        parts.append(
            '<p class="spine-head">'
            '<span class="gr-index">%02d</span>'
            '<span class="gr-tag">%s</span>'
            '<span class="spine-period">%s</span>'
            '<button type="button" class="spine-jump" data-stage="%s"'
            ' aria-label="Show stage %d on the globe">On globe</button>'
            '</p>' % (n, e(KIND_LABEL.get(s['kind'], s['kind'])),
                      e(s.get('period') or ''), e(s['id']), n))
        parts.append('<h3 class="spine-role">%s</h3>' % e(s['role']))

        if bullets:
            parts.append('<ul class="gr-bullets">' +
                         ''.join('<li>%s</li>' % e(b) for b in bullets) + '</ul>')
        if skills:
            parts.append('<p class="tags gr-skills">' +
                         ''.join('<span>%s</span>' % e(k) for k in skills) + '</p>')
        if projects:
            rows = []
            for k, nde in enumerate(projects):
                cat = CAT_BY_ID.get(nde['i'], {})
                rows.append(
                    '<li class="gr-twig" data-proj="%d"><a href="work.html#p-%s"'
                    ' aria-controls="projPanel" aria-expanded="false">'
                    '<span class="gr-twig-num">%s</span>'
                    '<span class="gr-twig-title">%s</span></a>'
                    '<span class="gr-twig-tag">%s</span></li>'
                    % (k, e(nde['i']), e(nde['i']),
                       e(cat.get('t') or nde.get('l') or ''), e(cat.get('tag') or '')))
            parts.append('<ul class="gr-tree">' + ''.join(rows) + '</ul>')
        parts.append('</article>')
        stages.append(''.join(parts))
    return '\n'.join(stages)


# ---------------------------------------------------------------- cards
PROJECTS = section('PROJECTS')

def card_markup(article):
    a = article
    idx = re.search(r'data-index="(\d+)"', a).group(1)
    cat = re.search(r'data-cat="([^"]*)"', a).group(1)
    raw_title = re.search(r'<h3>(.*?)</h3>', a, re.S).group(1)
    # The heading is already HTML-escaped in the source, so unescape it
    # before re-escaping for the attribute or it doubles up.
    title = html.unescape(re.sub(r'<[^>]+>', '', raw_title)).strip()
    a = a.replace('<article class="card', f'<article id="p-{idx}" class="card', 1)
    a = a.replace('data-index="%s"' % idx, 'data-index="%s" data-num="%s" data-title="%s"' % (
        idx, NUM_BY_ID[idx], html.escape(title, quote=True)), 1)

    # Which platform a project runs on is catalogue data, not something the
    # card author should have to remember twice: the chips are rendered here
    # from projects.json, right under the stack line. The parity check below
    # reads them back out of the built page.
    plats = ''.join('<span class="card-plat">%s</span>'
                    % html.escape(PLAT_LABEL[k], quote=False)
                    for k in CAT_BY_ID[idx].get('p', []))
    if plats:
        a, n = re.subn(r'(<span class="card-tag">.*?</span>)',
                       lambda m: m.group(1) + '<span class="card-plats">' + plats + '</span>',
                       a, count=1, flags=re.S)
        assert n == 1, 'p-%s has no card-tag to hang platforms on' % idx

    # A shipped app links to its store page; the address is catalogue data.
    store = CAT_BY_ID[idx].get('store')
    if store:
        a, n = re.subn(r'(<div class="tags">.*?</div>)',
                       lambda m: m.group(1) + '\n          <p class="card-store"><a class="inline-link" href="%s"'
                       ' target="_blank" rel="noopener">View on the App Store <span class="arr">→</span></a></p>'
                       % html.escape(store, quote=True),
                       a, count=1, flags=re.S)
        assert n == 1, 'p-%s has no tags to hang the store link on' % idx
    return a

CARDS = re.findall(r'<article class="card.*?</article>', PROJECTS, re.S)
# Catalogue order, not id order: ids are permanent, so a new project that
# belongs near the top still gets the next free id.
_ORDER = [p['i'] for p in CATALOGUE]
CARDS.sort(key=lambda a: _ORDER.index(re.search(r'data-index="(\d+)"', a).group(1)))
CARDS = [card_markup(a) for a in CARDS]
assert len(CARDS) == N_PROJ, (len(CARDS), N_PROJ)

# ------------------------------------------------------------- cache stamp
# The stamp is a hash of every script under assets/js. It goes on the main.js
# tag and main.js passes it to each module it imports, so changing any file
# invalidates the whole bundle at once. Without it a browser could keep
# globe-scene.js from an earlier deploy while running a fresh own-projects.js.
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


def page(name, title, desc, body, extra_js=''):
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
<html lang="en">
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


NO_GLOBE_NOTE = """<script>
  // Module scripts do not run at all from file://, and a WebGL
  // failure is only discovered once the globe has tried to
  // build. If nothing has taken the canvas over, say what is
  // missing rather than leaving an empty column. own-projects.js
  // marks the stage .is-live as soon as a scene exists.
  setTimeout(function () {
    var stage = document.getElementById('globeStage');
    var note = document.getElementById('globeFallback');
    if (!stage || !note || stage.classList.contains('is-live')) return;
    stage.hidden = true;
    note.hidden = false;
    var grid = stage.closest('.own-grid');
    if (grid) grid.classList.add('is-flat');
    var hint = document.querySelector('.globe-hint');
    if (hint) hint.hidden = true;
  }, 2000);
</script>
"""

# ================================================================ HOME
HOME_IDS = {'01', '20', '02', '03'}


def build_home():
    feat = [c for c in CARDS if re.search(r'data-index="(\d+)"', c).group(1) in HOME_IDS]
    # Home reads as a page, not a catalogue: the platform pills fold into the
    # stack line as plain words (skipping any the line already says), and the
    # stack list at the foot is styled as one muted sentence in CSS. The work
    # page keeps the pills, where they sit beside the platform filter.
    def _fold_plats(card):
        m = re.search(r'<span class="card-tag">([^<]*)</span><span class="card-plats">(.*?)</span></span>', card, re.S)
        if not m:
            return card
        words = [w.strip() for w in m.group(1).split('·')]
        # group(2) ends just before the last chip's </span>, so match on the open tag.
        for p in re.findall(r'<span class="card-plat">([^<]+)', m.group(2)):
            if p.lower() not in {w.lower() for w in words}:
                words.append(p)
        return card.replace(m.group(0), '<span class="card-tag">%s</span>' % ' · '.join(words), 1)
    feat = [_fold_plats(c) for c in feat]
    feat_html = '\n'.join(feat)

    career = f"""
      <!-- =+ CAREER =+ -->
      <section class="section" id="career">
        <div class="wrap">
          <div class="sec-head reveal">
            <p class="kicker">01 / Career</p>
            <h2>How the work grew</h2>
            <p class="sec-sub">
              From a degree in York to production apps in Hong Kong. Pick a stage to
              see the role, what it delivered, and the projects that came out of it.
            </p>
          </div>

          <div class="own-grid">
            <div class="own-globe-col">
              <div class="globe-stage" id="globeStage" tabindex="0" role="img"
                   aria-label="A particle globe built from land points, ringed with ten career-stage anchors. Turning it selects a stage, and a tree grows out of that anchor carrying the stage in words: the role at the crown, a number on each CV bullet, a project name at each twig. Drag it, or use the left and right arrow keys, to turn it."></div>

              <div class="globe-fallback" id="globeFallback" hidden>
                <p class="globe-fallback-note">
                  The interactive globe needs WebGL. Every stage and every project
                  is listed below.
                </p>
              </div>

              <p class="globe-cap">
                <span class="globe-key"><i></i>10 stages · {N_PROJ} projects</span>
                <span class="globe-hint">Drag to browse</span>
              </p>

              <!-- The CV floats beside the tree that carries it. Every word
                   here comes from branch-tree data at runtime, and the same
                   facts stay in the spine below for readers without WebGL,
                   without JS, or on a search engine. -->
              <aside class="cv-card" id="cvCard" aria-labelledby="cvCardRole" hidden>
                <div class="cv-head">
                  <p class="cv-meta">
                    <span class="cv-kind"></span>
                    <span class="cv-period"></span>
                  </p>
                  <div class="cv-nav">
                    <button type="button" class="cv-step" data-dir="-1" aria-label="Previous stage">‹</button>
                    <button type="button" class="cv-step" data-dir="1" aria-label="Next stage">›</button>
                  </div>
                </div>
                <h3 class="cv-role" id="cvCardRole"></h3>
                <ol class="cv-points"></ol>
                <p class="tags cv-skills"></p>
                <p class="cv-foot"></p>
              </aside>

              <!-- A project node opens here rather than navigating away. The
                   text is filled in from projects.json by own-projects.js, so
                   it cannot drift from the work page cards. Without JS this
                   element stays hidden and the twig link navigates as before. -->
              <div class="proj-panel" id="projPanel" role="region"
                   aria-labelledby="projPanelTitle" hidden>
                <button type="button" class="pp-close" aria-label="Close project">
                  <span aria-hidden="true">×</span>
                </button>
                <p class="pp-meta">
                  <span class="pp-num"></span>
                  <span class="pp-cat"></span>
                </p>
                <h3 class="pp-title" id="projPanelTitle"></h3>
                <p class="pp-plat"></p>
                <p class="pp-tag"></p>
                <p class="pp-lede"></p>
                <ul class="pp-points"></ul>
                <p class="tags pp-stack"></p>
                <a class="pp-more inline-link" href="#">Read the full case
                  <span class="arr">→</span></a>
              </div>
              {NO_GLOBE_NOTE}
            </div>

            <!-- The same tree as text. Hidden once the globe is live — the
                 card beside the tree carries these words then — and left in
                 place for no-WebGL, no-JS and search engines. -->
            <div class="spine" id="careerSpine">
{career_spine()}
            </div>
          </div>

          <p class="section-foot">
            <a class="inline-link" href="cv/Michael-Chun-Kin-Wu-CV.pdf" download>Read the full CV <span class="arr">→</span></a>
          </p>
        </div>
      </section>"""

    hero = """
      <header class="hero" id="top">
        <div class="wrap">
          <h1 class="hero-title">Michael Chun Kin&nbsp;Wu</h1>
          <p class="hero-lede">
            Software engineer in Hong Kong, shipping native <b>iOS and web</b> for banks
            and payment platforms, plus backend services, AI automation and real-time 3D.
          </p>
          <div class="hero-actions">
            <a href="work.html" class="btn">View the work <span class="arr">→</span></a>
          </div>
        </div>
      </header>"""

    body = f"""{hero}

{career}

      <!-- =+ SELECTED =+ -->
      <section class="section section-alt" id="selected">
        <div class="wrap">
          <header class="sec-head">
            <p class="kicker">Selected work</p>
            <h2 class="sec-title">Where to start</h2>
            <p class="sec-sub">All {N_PROJ} projects are on the work page, filterable by stack and category.</p>
          </header>
          <div class="cards-home">
{feat_html}
          </div>
          <p class="section-foot">
            <a class="inline-link" href="work.html">See all {N_PROJ} projects <span class="arr">→</span></a>
          </p>
        </div>
      </section>

      <!-- =+ FOCUS =+ -->
      <section class="section" id="focus">
        <div class="wrap">
          <header class="sec-head">
            <p class="kicker">Focus areas</p>
            <h2 class="sec-title">What I actually do</h2>
            <p class="sec-sub">Four lanes. Each one has shipped code behind it.</p>
          </header>
          <div class="focus-grid">
            <a class="focus-item" href="work.html?cat=mobile">
              <h3>Native iOS</h3>
              <p>SwiftUI, UIKit and HealthKit apps in the App Store, with iPhone and Apple Watch shipping from one codebase.</p>
              <span class="focus-go">See iOS work <span class="arr">→</span></span>
            </a>
            <a class="focus-item" href="work.html?cat=web">
              <h3>Web &amp; APIs</h3>
              <p>React and vanilla front ends over Django, Node and Postgres, with auth, queues, containers and real deploys.</p>
              <span class="focus-go">See web work <span class="arr">→</span></span>
            </a>
            <a class="focus-item" href="work.html?cat=ai">
              <h3>AI automation</h3>
              <p>Agent routing, LLM pipelines and Playwright-driven workflows that replace manual process.</p>
              <span class="focus-go">See AI work <span class="arr">→</span></span>
            </a>
            <a class="focus-item" href="work.html?cat=3d">
              <h3>Real-time 3D</h3>
              <p>WebGL geometry, procedural rigs and shader work running on the browser's own GPU.</p>
              <span class="focus-go">See 3D work <span class="arr">→</span></span>
            </a>
          </div>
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
                'Michael Chun Kin Wu is a software engineer in Hong Kong. Native iOS and web in production, plus backend services, AI automation and real-time 3D.',
                body)

# ================================================================ ABOUT

# ================================================================ WORK
def build_work():
    cards_html = '\n'.join(CARDS)
    body = f"""      <!-- =+ PAGE HEAD =+ -->
      <section class="page-head">
        <div class="wrap">
          <p class="kicker">Work</p>
          <h1 class="page-title">{N_WORD} projects, and how they were built</h1>
          <p class="page-lede">Every project here shipped something real: apps on the App Store, a service with users, a pipeline that ran unattended. Filter by category, search by stack, or sort the list to find the relevant thread.</p>
        </div>
      </section>

      <!-- =+ WORKSPACE =+ -->
      <section class="section section-alt" id="catalogue">
        <div class="wrap">
          <div class="workspace" id="workspace">
            <div class="workspace-bar">
              <div class="workspace-search">
                <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="7" cy="7" r="4.6"/><path d="M10.6 10.6 14 14"/></svg>
                <input type="search" id="workSearch" placeholder="Search projects, stack, description…" aria-label="Search projects" autocomplete="off" spellcheck="false">
                <button type="button" class="workspace-clear" id="workClear" aria-label="Clear search" hidden>×</button>
              </div>
              <div class="workspace-tools">
                <span class="workspace-count" id="workCount" aria-live="polite">{N_PROJ} projects</span>
                <label class="workspace-sort">
                  <span>Sort</span>
                  <select id="workSort" aria-label="Sort projects">
                    <option value="index">Featured order</option>
                    <option value="az">Title A–Z</option>
                    <option value="za">Title Z–A</option>
                    <option value="cat">Category</option>
                  </select>
                </label>
                <div class="view-toggle" role="group" aria-label="Layout">
                  <button type="button" id="viewGrid" class="is-active" aria-pressed="true">Grid</button>
                  <button type="button" id="viewList" aria-pressed="false">List</button>
                </div>
              </div>
            </div>
            <div class="filters" id="workFilters" role="group" aria-label="Filter by category"></div>
            <div class="work-grid" id="workGrid" data-view="grid">
{cards_html}
            </div>
            <p class="work-empty" id="workEmpty" hidden>No project matches that. <button type="button" class="inline-link" id="workReset">Clear filters</button></p>
          </div>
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
            <a class="btn btn-ghost" href="cv/Michael-Chun-Kin-Wu-CV.pdf" download>Download CV</a>
            <a class="btn" href="contact.html">Get in touch</a>
          </div>
        </div>
      </section>"""
    return page('work.html', 'Work — Michael Chun Kin Wu, Software Engineer',
                f'{N_WORD} shipped projects across native iOS, web, backend services, AI automation, real-time 3D, finance tooling and sports coaching. Filterable and searchable.',
                body)

# ================================================================ ABOUT
def build_about():
    stack = section('STACK')
    agents = section('AGENTS')
    edu = section('EDUCATION')

    career = """
      <!-- =+ CAREER =+ -->
      <section class="section" id="career">
        <div class="wrap">
          <div class="sec-head reveal">
            <p class="kicker">01 / Career</p>
            <h2>Four roles, one direction</h2>
            <p class="sec-sub">
              Four roles in four lines. Scope and outcomes for each one are on the
              home page and in the CV.
            </p>
          </div>

          <div class="career">
            <a class="career-row" href="index.html#career">
              <span class="career-date">Sep 2024 – Jun 2026</span>
              <span class="career-role">Software Developer</span>
              <span class="career-org">Octopus Cards Limited <em>via Appnovation</em></span>
              <span class="career-go">iOS + web-to-native <span class="arr">→</span></span>
            </a>
            <a class="career-row" href="index.html#career">
              <span class="career-date">Aug 2023 – Sep 2024</span>
              <span class="career-role">Software Developer</span>
              <span class="career-org">Hang Seng Bank <em>via GreenTomato</em></span>
              <span class="career-go">SwiftUI POC, 85% coverage <span class="arr">→</span></span>
            </a>
            <a class="career-row" href="index.html#career">
              <span class="career-date">Apr 2023 – Aug 2023</span>
              <span class="career-role">iOS Developer</span>
              <span class="career-org">GreenTomato</span>
              <span class="career-go">UIKit + MVVM <span class="arr">→</span></span>
            </a>
            <a class="career-row" href="index.html#career">
              <span class="career-date">Project</span>
              <span class="career-role">iOS Developer</span>
              <span class="career-org">Movie6 Mobile App</span>
              <span class="career-go">RxSwift, recommendations <span class="arr">→</span></span>
            </a>
          </div>
        </div>
      </section>"""

    body = f"""      <!-- =+ PAGE HEAD =+ -->
      <section class="page-head">
        <div class="wrap">
          <p class="kicker">About</p>
          <h1 class="page-title">Engineer first, iOS and web second</h1>
          <p class="page-lede">Three years across fintech and client teams, now working across native iOS, web, backend, AI automation and real-time 3D. Here is the path, the stack, and how the agent system routes work.</p>
        </div>
      </section>

{career}

{stack}

{agents}

<!-- =+ ROUTER SIM =+ -->
      <section class="section" id="router">
        <div class="wrap">
          <header class="sec-head reveal">
            <p class="kicker">Router</p>
            <h2>Which agent would handle it?</h2>
            <p class="sec-sub">
              The real Claw router dispatches by intent, so a mobile question never
              lands on a trading agent. This runs the same lane rules over your
              message and shows the routing decision. It runs the logic, not the
              live system.
            </p>
          </header>

          <div class="sim reveal">
            <form class="sim-form" id="simForm">
              <label class="sim-label" for="simInput">Describe a request</label>
              <div class="sim-row">
                <input type="text" id="simInput" class="sim-input" autocomplete="off" spellcheck="false"
                       placeholder="e.g. fix a crash in the SwiftUI watch app"
                       aria-describedby="simHint">
                <button type="submit" class="btn">Route it</button>
              </div>
              <p class="sim-hint" id="simHint">Try a few. The examples below are real cases from the system.</p>
            </form>

            <div class="sim-examples" aria-label="Example requests">
              <button type="button" class="chip sim-example" data-q="Fix a crash in the watchOS app">watchOS bug</button>
              <button type="button" class="chip sim-example" data-q="Backtest a moving average strategy on real price data">Backtest a strategy</button>
              <button type="button" class="chip sim-example" data-q="Design a volleyball drill for the youth team">Volleyball drill</button>
              <button type="button" class="chip sim-example" data-q="Handle a new client lead and send the proposal">New client lead</button>
              <button type="button" class="chip sim-example" data-q="What is the weather in Hong Kong tomorrow">Weather</button>
            </div>

            <div class="sim-result" id="simResult" hidden aria-live="polite">
              <div class="sim-verdict">
                <span class="sim-verdict-label">Routed to</span>
                <strong class="sim-agent" id="simAgent">—</strong>
                <span class="sim-role" id="simRole">—</span>
              </div>
              <div class="sim-track" id="simTrack" aria-hidden="true"></div>
              <ul class="sim-why" id="simWhy"></ul>
            </div>
          </div>
        </div>
      </section>

{edu}

      <!-- =+ CTA =+ -->
      <section class="cta-band">
        <div class="wrap cta-inner">
          <div class="cta-copy">
            <h2 class="cta-title">Want the dates and the detail?</h2>
            <p class="cta-text">The CV covers every role with scope and outcomes, three pages long.</p>
          </div>
          <div class="cta-actions">
            <a class="btn btn-ghost" href="cv/Michael-Chun-Kin-Wu-CV.pdf" download>Download CV</a>
            <a class="btn" href="contact.html">Get in touch</a>
          </div>
        </div>
      </section>"""
    return page('about.html', 'About — Michael Chun Kin Wu, Software Engineer',
                'Experience, engineering stack, the multi-agent routing system, and education — from Michael Chun Kin Wu, a software engineer in Hong Kong.',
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
      <section class="page-head">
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

# ================================================================ write
OUT = {
    'index.html': build_home(),
    'work.html': build_work(),
    'about.html': build_about(),
    'contact.html': build_contact(),
}

for fn, content in OUT.items():
    p = os.path.join(ROOT, fn)
    open(p, 'w', encoding='utf-8').write(content)
    print(f'{fn:14} {len(content):7,} bytes  cards={len(re.findall(chr(60) + "article [^>]*class=" + chr(34) + "card", content))}')

print('\n--- checks ---')
for fn, c in OUT.items():
    print(f'{fn:14} main={c.count(chr(60) + "main id=" + chr(34) + "main" + chr(34) + chr(62))}  skip={"skip-link" in c}')
assert len(re.findall(r'<article [^>]*class="card', OUT['work.html'])) == N_PROJ
assert len(re.findall(r'<article [^>]*class="card', OUT['index.html'])) == len(HOME_IDS)
titles = [re.sub(r'<[^>]+>', '', re.search(r'<h3>(.*?)</h3>', a, re.S).group(1)).strip() for a in CARDS]
for t in titles:
    assert any(t in c for c in OUT.values()), f'lost title {t}'
print(f'all {len(titles)} card titles present across pages: OK')

# The catalogue cards are still authored in HTML (they carry images and OSS
# attribution that the JSON catalogue does not), so nothing in the build
# would otherwise notice if one drifted from projects.json. Compare every
# field the catalogue claims to own.
def _flat(s):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', s))).strip()

_card_html = re.findall(r'<article\b[^>]*class="card[^"]*".*?</article>', OUT['work.html'], re.S)
assert len(_card_html) == len(CATALOGUE), (len(_card_html), len(CATALOGUE))
for _c, _p in zip(_card_html, CATALOGUE):
    _pid = re.search(r'id="p-(\w+)"', _c).group(1)
    _t = _flat(re.search(r'<h3>(.*?)</h3>', _c, re.S).group(1))
    _l = _flat(re.search(r'<p class="card-lede">(.*?)</p>', _c, re.S).group(1))
    _b = [_flat(x) for x in re.findall(r'<li>(.*?)</li>',
          re.search(r'<ul class="card-list">(.*?)</ul>', _c, re.S).group(1), re.S)]
    _g = re.findall(r'<span>([^<]+)</span>',
                    re.search(r'<div class="tags">(.*?)</div>', _c, re.S).group(1))
    _pl_block = re.search(r'<span class="card-plats">(.*?)</span>\s*(?=<h3>)', _c, re.S)
    assert _pl_block, f'p-{_pid} has no platform chips'
    _pl = re.findall(r'<span class="card-plat">([^<]+)</span>', _pl_block.group(1))
    assert _pid == _p['i'], f'card order: {_pid} vs catalogue {_p["i"]}'
    assert _t == _flat(_p['t']), f'p-{_pid} title drifted from the catalogue'
    assert _l == _flat(_p['l']), f'p-{_pid} lede drifted from the catalogue'
    assert _b == [_flat(x) for x in _p['b']], f'p-{_pid} bullets drifted from the catalogue'
    assert _g == _p['g'], f'p-{_pid} tags drifted from the catalogue'
    assert _pl == [PLAT_LABEL[k] for k in _p['p']], f'p-{_pid} platforms drifted from the catalogue'
print(f'all {len(_card_html)} cards match projects.json: OK')
for fn, c in OUT.items():
    assert c.count('<main id="main">') == 1, fn
    assert c.count('</main>') == 1, fn
    assert c.count('</body>') == 1, f'{fn} duplicate </body>'
    assert c.count('</html>') == 1, f'{fn} duplicate </html>'
    assert c.count('<footer') == 1, f'{fn} duplicate footer'
    assert c.count('assets/js/main.js') == 1, f'{fn} duplicate main.js'
print('one <main>, one </body>, one </html>, one footer, one main.js per page: OK')
