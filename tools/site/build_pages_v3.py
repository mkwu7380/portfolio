#!/usr/bin/env python3
"""Generate the four static pages of the portfolio from the single-page source.

The source file is the already-verified deployed index.html. We split it on
its section markers and re-assemble four pages, so every project card,
timeline entry, stack row and contact link is carried over byte-for-byte.
"""
import re, os, html, sys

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
                  '<link rel="stylesheet" href="assets/css/style.css">\n<link rel="stylesheet" href="assets/css/extensions.css">')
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
      <p>Built with plain HTML, CSS and JS · Gait rig rendered with Three.js</p>
    </div>
  </footer>"""

# ---------------------------------------------------------------- hero
HERO = section('HERO')

def rewrite_hero():
    h = HERO.replace('<main id="main">', '')
    # The hero's "See the work" action now points at the work page.
    h = h.replace('<a href="#projects" class="btn btn-ghost">See the work</a>',
                  '<a href="work.html" class="btn btn-ghost">See the work</a>')

    # Extra telemetry readouts for the console. The contact readout gets a
    # label so the row reads as measurements rather than bare numbers.
    h = h.replace(
        '<span id="outContact">SWING</span>',
        '<span>CONTACT <b id="outContact">58%</b></span>\n          <span>STEPS <b id="outSteps">0</b></span>\n          <span>PHASE <b id="outPhase">0%</b></span>')

    # The interaction hint moves into the console, which already carries
    # the same guidance, so it no longer collides with the readout.
    h = h.replace(
        '<span class="stage-label br">Scroll \u2014 cadence<br>Click \u2014 analysis</span>',
        '')
    assert 'stage-label br' not in h, 'the interaction hint was not removed'

    # The control console sits directly under the rig.
    console = """
      <div class="hero-console" id="heroConsole" hidden>
        <div class="console-head">
          <span class="console-label">Gait rig console</span>
          <span class="console-note">Drag to orbit · scroll to change cadence · click for vectors</span>
        </div>
        <div class="console-row">
          <button type="button" class="console-btn" id="rigPlay" aria-pressed="false">
            <span data-rig-play-label>Pause</span>
          </button>
          <label class="console-field">
            <span>Cadence</span>
            <input type="range" id="rigCadence" min="30" max="200" step="1" value="74"
                   aria-label="Cadence in steps per minute">
            <span class="console-out" id="rigCadenceVal">74 spm</span>
          </label>
          <label class="console-field">
            <span>Phase</span>
            <input type="range" id="rigPhase" min="0" max="100" step="1" value="0"
                   aria-label="Position in the walk cycle">
            <span class="console-out" id="rigPhaseVal">0%</span>
          </label>
          <button type="button" class="console-btn" id="rigAnalysis" aria-pressed="false">
            <span data-rig-analysis-label>Show vectors</span>
          </button>
        </div>
      </div>
"""
    h = h.replace('    </div>\n\n    <div class="hero-stats">',
                  console + '\n    </div>\n\n    <div class="hero-stats">')
    assert 'heroConsole' in h, 'console not injected'
    return h.strip()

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
    a = a.replace('data-index="%s"' % idx, 'data-index="%s" data-title="%s"' % (
        idx, html.escape(title, quote=True)), 1)
    return a

CARDS = re.findall(r'<article class="card.*?</article>', PROJECTS, re.S)
CARDS.sort(key=lambda a: int(re.search(r'data-index="(\d+)"', a).group(1)))
CARDS = [card_markup(a) for a in CARDS]
assert len(CARDS) == 19, len(CARDS)

# ---------------------------------------------------------------- shared
def page(name, title, desc, body, extra_js=''):
    head = build_head(title, desc, name)
    scripts = '\n    <script type="module" src="assets/js/main.js"></script>'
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

# ================================================================ HOME
def build_home():
    feat = [c for c in CARDS if re.search(r'data-index="(\d+)"', c).group(1) in {'01', '02', '03'}]
    feat_html = '\n'.join(feat)

    experience = """
      <!-- =+ EXPERIENCE =+ -->
      <section class="section" id="experience">
        <div class="wrap">
          <div class="sec-head reveal">
            <p class="kicker">01 / Experience</p>
            <h2>Where the work has been</h2>
            <p class="sec-sub">
              Three years across fintech, seconded into client teams. The through-line is
              shipping mobile features that survive contact with production traffic — and
              keeping the Android counterpart in step.
            </p>
          </div>

          <div class="tl">

            <article class="tl-item reveal">
              <div class="tl-meta">
                <span class="tl-date">Sep 2024 — Jun 2026</span>
                <span class="tl-badge">Secondment</span>
              </div>
              <div>
                <h3>Software Developer <span class="tl-org">· Octopus Cards Limited, via Appnovation</span></h3>
                <ul>
                  <li>Architected and delivered native <b>iOS (Swift)</b> features for the Octopus app, aligning architecture, logic and UX with the Android (Kotlin) team to keep feature parity across platforms.</li>
                  <li>Integrated <b>iAM Smart</b> — HKSAR digital identity — <b>OAuth 2.0</b> authentication on iOS, including app-to-app redirect, authorization-code exchange and secure token storage in the Keychain, aligned with the Android implementation.</li>
                  <li>Designed the <b>web-to-native architecture</b>: React JS web components embedded in native WebViews, with a JavaScript bridge for secure data exchange, deep linking and navigation.</li>
                  <li>Developed React JS front-end modules backed by <b>Node.js services</b> and REST APIs powering in-app web journeys.</li>
                  <li>Coordinated with PMs and third-party vendors; managed sprints in Jira and automated builds via CI/CD.</li>
                  <li>Used <b>Claude</b> as an AI coding assistant to accelerate code reviews, prototype architectural designs and generate boilerplate.</li>
                </ul>
                <div class="tags"><span>Swift</span><span>React JS</span><span>Node.js</span><span>iAM Smart OAuth 2.0</span><span>WebView / JS bridge</span><span>Android alignment</span><span>Jira</span><span>CI/CD</span></div>
              </div>
            </article>

            <article class="tl-item reveal">
              <div class="tl-meta">
                <span class="tl-date">Aug 2023 — Sep 2024</span>
                <span class="tl-badge">Secondment</span>
              </div>
              <div>
                <h3>Software Developer <span class="tl-org">· Hang Seng Bank, via GreenTomato</span></h3>
                <ul>
                  <li>Created the <b>iOS POC from scratch in SwiftUI</b>, architected with MVVM and clean-architecture principles following banking design guidelines.</li>
                  <li>Aligned architecture, business logic and UI behaviour with the Android (Kotlin) team to keep the iOS and Android apps consistent.</li>
                  <li>Translated business requirements into detailed technical designs, reviewed against the Android implementation.</li>
                  <li>Implemented comprehensive unit testing reaching <b>85% code coverage</b>; strengthened UI and E2E testing to reduce defects.</li>
                  <li>Delivered <b>three major releases on schedule</b>, coordinated with the Android team.</li>
                  <li>Resolved concurrency issues in cloud-deployed workflows — thread safety, race conditions and deadlocks.</li>
                  <li>Streamlined iOS build and deployment with <b>Jenkins</b> CI/CD pipelines.</li>
                </ul>
                <div class="tags"><span>SwiftUI</span><span>MVVM</span><span>Clean Architecture</span><span>XCTest</span><span>E2E testing</span><span>Jenkins</span><span>CI/CD</span><span>AWS</span></div>
              </div>
            </article>

            <article class="tl-item reveal">
              <div class="tl-meta">
                <span class="tl-date">Apr 2023 — Aug 2023</span>
              </div>
              <div>
                <h3>iOS Developer <span class="tl-org">· GreenTomato</span></h3>
                <ul>
                  <li>Built an enterprise iOS app in <b>UIKit with MVVM</b>, integrating RESTful APIs with data caching in an Agile team.</li>
                  <li>Explored <b>Kotlin Multiplatform Mobile (KMM)</b> concepts to accelerate the cross-platform learning curve.</li>
                </ul>
                <div class="tags"><span>UIKit</span><span>MVVM</span><span>KMM</span><span>RESTful APIs</span><span>Caching</span></div>
              </div>
            </article>

            <article class="tl-item reveal">
              <div class="tl-meta">
                <span class="tl-date">Project</span>
              </div>
              <div>
                <h3>Movie6 Mobile App <span class="tl-org">· GreenTomato</span></h3>
                <ul>
                  <li>Fixed UI and logic defects using <b>RxSwift</b> and integrated AI-driven recommendation features with the product manager.</li>
                  <li>Improved test coverage and refactored legacy code.</li>
                </ul>
                <div class="tags"><span>RxSwift</span><span>XCTest</span></div>
              </div>
            </article>

          </div>

          <p class="section-foot">
            <a class="inline-link" href="cv/Michael-Chun-Kin-Wu-CV.pdf" download>Read the full CV <span class="arr">→</span></a>
          </p>
        </div>
      </section>"""

    own_projects = """
      <!-- =+ OWN PROJECTS =+ -->
      <section class="section" id="own">
        <div class="wrap">
          <div class="sec-head reveal">
            <p class="kicker">02 / Own projects</p>
            <h2>Built for myself, running now</h2>
            <p class="sec-sub">
              Not client work and not demos — three systems I designed, operate and fix
              when they break. All of them run on hardware in Hong Kong. The globe indexes
              every project here: turn it and the panel says what that one did.
            </p>
          </div>

          <div class="own-grid">
            <div class="own-globe-col">
              <div class="globe-stage" id="globeStage" tabindex="0" role="img"
                   aria-label="A particle globe built from land points, ringed with nineteen project nodes. Turning it selects a project and the panel below reads out what that project did. Drag it, or use the left and right arrow keys, to turn it."></div>

              <div class="globe-fallback" id="globeFallback" hidden>
                <p class="globe-fallback-note">
                  These three systems run on one machine in Hong Kong. The interactive
                  globe needs WebGL — the project index below does not.
                </p>
              </div>

              <p class="globe-cap">
                <span class="globe-key"><i></i>19 projects</span>
                <span class="globe-hint">Drag to browse</span>
              </p>
            </div>

            <div class="own-list">

              <article class="own-item reveal">
                <div class="own-head">
                  <span class="own-num">01</span>
                  <span class="own-when">2026 — Present</span>
                </div>
                <h3>AI Operations Assistant Platform</h3>
                <ul>
                  <li>Designed and operate a <b>multi-agent AI automation system</b> with provider failover for guaranteed uptime, and manage OAuth token lifecycle for third-party API integrations.</li>
                  <li>Diagnose live production issues through structured root-cause testing rather than assumption — a verify-before-claim discipline suited to data-sensitive operations.</li>
                </ul>
                <div class="tags"><span>AI / LLM integration</span><span>OAuth &amp; API auth</span><span>Workflow automation</span><span>Production debugging</span></div>
              </article>

              <article class="own-item reveal">
                <div class="own-head">
                  <span class="own-num">02</span>
                  <span class="own-when">2026 — Present</span>
                </div>
                <h3>Self-Hosted Generative AI Image &amp; Video Pipeline</h3>
                <ul>
                  <li>Run open-source image models <b>(Qwen Image text-to-image and image-edit)</b> through ComfyUI on a local GPU machine instead of relying only on paid cloud APIs.</li>
                  <li>Built a Python wrapper turning exported ComfyUI workflows into reusable templates with named placeholders — prompt, seed, steps, input image — submitting to the ComfyUI API, polling for completion and collecting outputs, usable from the CLI and scheduled jobs.</li>
                  <li>Automated daily pipelines that generate storyboard images locally, produce short clips via a cloud video model, edit them together and deliver through Telegram; an unattended end-to-end run has completed.</li>
                  <li>Designed a fallback to a cloud image model when the local machine is unreachable, and checks outputs before delivery.</li>
                </ul>
                <div class="tags"><span>ComfyUI</span><span>Qwen Image</span><span>Python automation</span><span>REST API</span><span>Local GPU inference</span></div>
              </article>

              <article class="own-item reveal">
                <div class="own-head">
                  <span class="own-num">03</span>
                  <span class="own-when">2026 — Present</span>
                </div>
                <h3>Job Application Automation Pipeline</h3>
                <ul>
                  <li>Python pipeline scanning job sources and ATS APIs on a schedule — <b>about 12,000 listings per run</b> — filtering with rule-based and LLM scoring, then tailoring a CV and cover letter per role with a fact-check step that rejects claims not backed by the master CV.</li>
                  <li>Delivers each shortlisted job to Telegram as an approval card; one tap sends the application over SMTP or opens a pre-filled ATS form for a human to review, so nothing is submitted unattended.</li>
                  <li>Operated in production: persistent job and event store, de-duplication, logged send failures instead of silent ones, and fixes found by reading live logs.</li>
                </ul>
                <div class="tags"><span>Python</span><span>LLM integration</span><span>Playwright</span><span>SMTP</span><span>Telegram Bot API</span><span>SQLite</span></div>
              </article>

            </div>
          </div>
        </div>
      </section>"""

    hero = """
      <header class="hero" id="top">
        <div class="wrap">
          <div class="hero-grid">
            <div class="hero-copy">
              <div class="eyebrow"><span class="mark"></span>Hong Kong · Available for senior mobile &amp; backend roles</div>

              <h1 class="hero-title">
                <span class="line">Michael</span>
                <span class="line">Chun Kin&nbsp;Wu</span>
              </h1>

              <div class="hero-role">Software Engineer</div>
              <div class="hero-focus">Native mobile · Backend services · AI automation · Real-time 3D</div>
            </div>

            <div class="hero-aside">
              <p class="hero-lede">
                I write software that ships to production and stays there. Most of my
                work is native <b>iOS and watchOS</b> for banks and payment platforms —
                and the same years cover <b>backend services</b>, <b>AI automation</b>
                and <b>real-time 3D</b> on the web.
              </p>

              <div class="hero-actions">
                <a href="cv/Michael-Chun-Kin-Wu-CV.pdf" class="btn" download>
                  Download CV <span class="arr">→</span>
                </a>
                <a href="work.html" class="btn btn-ghost">See the work</a>
              </div>
            </div>
          </div>

          <div class="hero-stats">
            <div class="stat"><b>3+</b><span>Years shipping production apps</span></div>
            <div class="stat"><b>85%</b><span>Unit-test coverage on banking POC</span></div>
            <div class="stat"><b>19</b><span>Projects built end to end</span></div>
            <div class="stat"><b>5</b><span>Self-hosted AI agents</span></div>
          </div>
        </div>
      </header>"""

    body = f"""{hero}

{experience}

{own_projects}

      <!-- =+ SELECTED =+ -->
      <section class="section section-alt" id="selected">
        <div class="wrap">
          <header class="sec-head">
            <p class="kicker">Selected work</p>
            <h2 class="sec-title">Three things worth reading first</h2>
            <p class="sec-sub">The full catalogue lives on the work page — 19 projects, filterable by stack and category.</p>
          </header>
          <div class="cards-home">
{feat_html}
          </div>
          <p class="section-foot">
            <a class="inline-link" href="work.html">See all 19 projects <span class="arr">→</span></a>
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
              <span class="focus-num">01</span>
              <h3>Native mobile</h3>
              <p>SwiftUI, UIKit and HealthKit apps in the App Store, with watchOS companions sharing one framework.</p>
              <span class="focus-go">See mobile work <span class="arr">→</span></span>
            </a>
            <a class="focus-item" href="work.html?cat=web">
              <span class="focus-num">02</span>
              <h3>Backend &amp; APIs</h3>
              <p>Django, Node and Postgres services with auth, queues, containers and real deployment pipelines.</p>
              <span class="focus-go">See web work <span class="arr">→</span></span>
            </a>
            <a class="focus-item" href="work.html?cat=ai">
              <span class="focus-num">03</span>
              <h3>AI automation</h3>
              <p>Agent routing, LLM pipelines and Playwright-driven workflows that replace manual process.</p>
              <span class="focus-go">See AI work <span class="arr">→</span></span>
            </a>
            <a class="focus-item" href="work.html?cat=3d">
              <span class="focus-num">04</span>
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
            <h2 class="cta-title">Looking for a mobile or backend engineer in Hong Kong?</h2>
            <p class="cta-text">I am open to Senior and Staff roles, with a preference for Mobile Core and Account &amp; Risk work. I read every message that comes in.</p>
          </div>
          <div class="cta-actions">
            <a class="btn" href="contact.html">Get in touch</a>
            <a class="btn btn-ghost" href="cv/Michael-Chun-Kin-Wu-CV.pdf" download>Download CV</a>
          </div>
        </div>
      </section>"""
    return page('index.html', 'Michael Chun Kin Wu — Software Engineer',
                'Michael Chun Kin Wu is a software engineer in Hong Kong. Native iOS and watchOS in production, plus backend services, AI automation and real-time 3D on the web.',
                body)

# ================================================================ ABOUT

# ================================================================ WORK
def build_work():
    cards_html = '\n'.join(CARDS)
    body = f"""      <!-- =+ PAGE HEAD =+ -->
      <section class="page-head">
        <div class="wrap">
          <p class="kicker">Work</p>
          <h1 class="page-title">Nineteen projects, and how they were built</h1>
          <p class="page-lede">Every project here shipped something real — an app on the App Store, a service with users, a pipeline that ran unattended. Filter by category, search by stack, or sort the list to find the relevant thread.</p>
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
                <span class="workspace-count" id="workCount" aria-live="polite">19 projects</span>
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
                'Nineteen shipped projects across native mobile, backend services, AI automation, real-time 3D, finance tooling and sports coaching. Filterable and searchable.',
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
              The shape of it in four lines. Every role, with scope and outcomes, is
              written out in full on the home page.
            </p>
          </div>

          <div class="career">
            <a class="career-row" href="index.html#experience">
              <span class="career-date">Sep 2024 — Jun 2026</span>
              <span class="career-role">Software Developer</span>
              <span class="career-org">Octopus Cards Limited <em>via Appnovation</em></span>
              <span class="career-go">iOS + web-to-native <span class="arr">→</span></span>
            </a>
            <a class="career-row" href="index.html#experience">
              <span class="career-date">Aug 2023 — Sep 2024</span>
              <span class="career-role">Software Developer</span>
              <span class="career-org">Hang Seng Bank <em>via GreenTomato</em></span>
              <span class="career-go">SwiftUI POC, 85% coverage <span class="arr">→</span></span>
            </a>
            <a class="career-row" href="index.html#experience">
              <span class="career-date">Apr 2023 — Aug 2023</span>
              <span class="career-role">iOS Developer</span>
              <span class="career-org">GreenTomato</span>
              <span class="career-go">UIKit + MVVM <span class="arr">→</span></span>
            </a>
            <a class="career-row" href="index.html#experience">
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
          <h1 class="page-title">Engineer first, iOS specialist second</h1>
          <p class="page-lede">Three years across fintech and client teams, now working across mobile, backend, AI automation and real-time 3D. Here is the path, the stack, and how the agent system routes work.</p>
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
              message and shows the routing decision — it is a demo of the logic,
              not the live system.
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
              <p class="sim-hint" id="simHint">Try a few — the examples below are real cases from the system.</p>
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
          <p class="page-lede">Open to Senior and Staff mobile or backend roles in Hong Kong, with a preference for Mobile Core and Account &amp; Risk work. No sponsorship required.</p>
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
              <p>Ownership of a real surface — a client, a service, or a shipped app — not a slice of a roadmap.</p>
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
              Answer honestly — the point is to rule each other out early, not
              to talk you into it.
            </p>
          </header>

          <form class="fit-form" id="fitForm" novalidate>
            <fieldset class="fit-group">
              <legend>1. Does the role own production code?</legend>
              <p class="fit-hint">Senior or Staff level, with real systems behind it — not a research spike.</p>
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
                'Contact Michael Chun Kin Wu — software engineer in Hong Kong, open to Senior and Staff mobile or backend roles. Email, phone, CV download.',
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
assert len(re.findall(r'<article [^>]*class="card', OUT['work.html'])) == 19
assert len(re.findall(r'<article [^>]*class="card', OUT['index.html'])) == 3
titles = [re.sub(r'<[^>]+>', '', re.search(r'<h3>(.*?)</h3>', a, re.S).group(1)).strip() for a in CARDS]
for t in titles:
    assert any(t in c for c in OUT.values()), f'lost title {t}'
print(f'all {len(titles)} card titles present across pages: OK')
for fn, c in OUT.items():
    assert c.count('<main id="main">') == 1, fn
    assert c.count('</main>') == 1, fn
    assert c.count('</body>') == 1, f'{fn} duplicate </body>'
    assert c.count('</html>') == 1, f'{fn} duplicate </html>'
    assert c.count('<footer') == 1, f'{fn} duplicate footer'
    assert c.count('assets/js/main.js') == 1, f'{fn} duplicate main.js'
print('one <main>, one </body>, one </html>, one footer, one main.js per page: OK')
