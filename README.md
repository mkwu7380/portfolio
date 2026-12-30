# Portfolio — Michael Chun Kin Wu

Static portfolio site: CV, professional experience, and projects built across
the Hermes agent profiles (ios, personal, company, trading, sports).

## Structure

```
index.html                 home — the walk round the particle Earth, selected work, focus areas
work.html                  every project — filters, search, sort, grid/list, expandable detail
about.html                 the whole career, stack, multi-agent work, education, router simulator
contact.html               contact details, CV, copy actions, role-condition form
assets/css/style.css       tokens and base styles (ink dots: black, white, grey)
assets/css/extensions.css  the walk scene and the page components
assets/js/main.js          shared behaviour, page-aware via <body data-page="...">
assets/js/page-transition.js  cross-page transition (Three.js sheet, native fallback)
assets/js/walk.js          the particle Earth and the particle person, on all four pages
assets/walk/               its data: body dots, land bitmap, joints, two app screens
assets/js/palette.js       Cmd/Ctrl+K command palette across pages, actions and projects
assets/js/work.js          catalogue workspace — URL-backed filters, search, sort, views
assets/js/simulator.js     agent-router simulator mirroring the real profile lanes
assets/js/fit-form.js      role-condition form on the contact page
assets/js/data/projects.js ES module export of the project catalogue (no runtime fetch)
assets/js/data/projects.json   the project catalogue, source of truth
assets/js/data/chronology-evidence.json   generated: verified dates + basis per project
assets/js/data/branch-tree.json           generated: CV spine -> project tree
assets/vendor/              vendored Three.js 0.180.0 (three.module + three.core)
assets/img/                screenshots + architecture diagrams (SVG)
tools/site/                the site pipeline — scanner, tree builder, generator, drift guard
cv/cv.html                 print source for the PDF CV
cv/Michael-Chun-Kin-Wu-CV.pdf   downloadable CV
tools/bake/                Rust helper that makes the body dots and the land bitmap
HANDOFF.md                 session handoff: state, commands, open work
```

## Design

Black, white and grey only. The memorable thing is one scene, so the rest stays
plain: big condensed headings (Sofia Sans Extra Condensed), open space instead of
boxes, round controls. No build step, no package manager; Three.js is vendored and
`assets/vendor/three.module.min.js` always ships with `three.core.min.js`.

`walk.js` draws everything as ink dots whose size stands for shade: black on light
paper by day, light on black at night. On the home page, scrolling walks the person
from York and London to Hong Kong, then once round the Earth for each later job. The
gait follows standard joint-angle curves; dragging the Earth walks a full lap. Work,
About and Contact each show one quiet scene in the page head.

- Without WebGL or JavaScript the stops read as a plain list.
- With `prefers-reduced-motion` the person stands still at each stop.
- Drawing stops while the scene is off screen.

The body comes from a CC0 MakeHuman-derived mesh. To remake the data:

```bash
cd tools/bake && cargo build --release
./target/release/bake human <female_base.glb> 30000 ../../assets/walk/human.bin ../../assets/walk/heads.json
git show 343d489:assets/js/globe-scene.js > /tmp/globe-scene.js   # the land points
./target/release/bake land /tmp/globe-scene.js ../../assets/walk/land.bin
```

The share image `assets/img/og.png` is the home page's first screen at 1200x630.

## Page transition

Navigation between pages is covered by a paper sheet that rises over the outgoing
page and keeps rising off the top on the incoming one, so the two halves read as
one continuous movement. The sheet carries the site's hairline grid and a dashed
black measuring edge.

- Outgoing: a same-origin link click is intercepted, the sheet covers the page,
  then the navigation happens.
- Incoming: an inline script in the head paints a flat paper panel before the
  first frame, the WebGL sheet takes over from it, and the sheet lifts away.
- Back / forward: the same sheet is drawn into the outgoing snapshot.
- Fallbacks: without WebGL the browser's own cross-document transition is used;
  with `prefers-reduced-motion` the links behave like ordinary links.

The Three.js import is dynamic, so a failure to load the library can never stop
the visitor from navigating.

## Local preview

```bash
cd ~/project/portfolio
python3 -m http.server 8899 --bind 127.0.0.1
# open http://127.0.0.1:8899/
```

## Regenerating the CV PDF

The PDF is rendered from `cv/cv.html` with headless Chrome, so it stays
consistent with the site:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="$HOME/project/portfolio/cv/Michael-Chun-Kin-Wu-CV.pdf" \
  "file://$HOME/project/portfolio/cv/cv.html"
```

## Regenerating the OG card

```bash
# serve the site, then capture assets/img/og-card.html at 1200x630
# (or open it directly in Chrome and screenshot)
```

## Site pipeline

The four pages are generated. Everything runs from one command:

```bash
python3 tools/site/run_pipeline.py
```

It scans the project roots for verified dates, rebuilds the CV-to-project
branch tree, and finishes by regenerating the pages into a temp directory and
diffing them against the committed files. Exit `0` means the committed pages
still match the generator exactly; exit `1` means drift.

Run `python3 tools/site/check_drift.py` on its own after editing a generated
page, and before every commit. Never hand-edit `index.html`, `work.html`,
`about.html` or `contact.html` — edit `tools/site/build_pages_v3.py` (or
`tools/site/index.source.html` where it feeds the builder) and regenerate.

See `HANDOFF.md` for the current state, the open work and the evidence rules.

## Content source of truth

Professional history and the personal-projects section come from
`~/project/job-hunter/cv/master_cv.md`, frozen in this repo at
`tools/site/source/master_cv.md`. The generator and the tree builder read the
frozen copy, so the site rebuilds identically on any machine.

Project dates are not hand-written. `tools/site/scan_chronology.py` reads the
Git history of each project and records, per project, the date, its basis
(`git-first-author-date` or the `earliest-own-file-mtime` fallback) and the
origin remote. Nothing on the site states a date that the scanner did not
verify.

The router simulator on the about page mirrors the real Hermes profile lanes
(`personal`, `company`, `trading`, `sports`, `ios`) and their precedence rules.
If a profile's scope changes, update `assets/js/simulator.js` to match.

## Deployment

GitHub Pages via the `deploy.yml` workflow — push to `main` and the site
publishes automatically. Repository settings: Pages → Source → GitHub Actions.

## Notes

- No build step, no dependencies, no framework — plain HTML/CSS/JS.
- The scroll-reveal animation degrades safely: without JavaScript (or in a
  background tab where `IntersectionObserver` never fires) all content stays
  visible.
- `prefers-reduced-motion` disables the animation.
- The work page state lives in the URL (`?cat=`, `?q=`, `?sort=`, `?view=`), so a
  filtered view can be shared or bookmarked and the back button works.
- Project data is an ES module rather than a runtime `fetch`, so the site still
  works when opened directly from disk over `file://`.
