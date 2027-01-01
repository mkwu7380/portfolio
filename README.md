# Portfolio — Michael Chun Kin Wu

Static portfolio site: CV, professional experience, and projects built across
native iOS, web and automation.

## Structure

```
index.html                 home — the walk round the particle Earth, three jobs to try, two apps
work.html                  jobs, apps and projects, one at a time, each with something to try
about.html                 the whole career, stack, education
contact.html               contact details, CV, copy actions, role-condition form
assets/css/style.css       tokens and base styles (ink dots: black, white, grey)
assets/css/extensions.css  the walk scene and the page components
docs/DESIGN.md             the design system: space, type, parts, scene rules
assets/css/theme.css       the look: pine green, glass, the sheet and the picture viewer (loads last)
assets/ts/main.ts          shared behaviour, page-aware via <body data-page="...">
assets/ts/head.ts          runs before the first paint: scripted look, incoming transition
assets/ts/page-transition.ts  cross-page transition (Three.js sheet, native fallback)
assets/ts/walk.ts          the particle Earth and the particle person
assets/ts/palette.ts       Cmd/Ctrl+K search across pages, actions and projects
assets/ts/play.ts          the work you can try: panel switcher, phones, one demo per job or project
assets/ts/fit-form.ts      role-condition form on the contact page
assets/ts/components/      shared parts: gestures (drag, pinch), sheet, zoom
assets/ts/data/projects.ts generated: typed export of the project catalogue
assets/js/*.js             built from assets/ts by `npm run build`; not in the repo
assets/walk/               the Earth's data: body dots, land bitmap, joints, two app screens
assets/js/data/projects.json   the project catalogue, source of truth
assets/js/data/chronology-evidence.json   generated: verified dates + basis per project
assets/js/data/branch-tree.json           generated: CV spine -> project tree
assets/vendor/              vendored Three.js 0.180.0 (three.module + three.core)
assets/img/                share image, and apps/ with the app screens
tools/site/                the site pipeline — scanner, tree builder, generator, drift guard
cv/cv.html                 print source for the PDF CV
cv/Michael-Chun-Kin-Wu-CV.pdf   downloadable CV
tools/bake/                Rust helper that makes the body dots and the land bitmap
HANDOFF.md                 session handoff: state, commands, open work
```

## Design

White, light grey and near-black with one pine green (MK, 2027-01-01). The memorable
thing is one scene, so the rest stays flat; glass is only for what floats. Type is the
system font, with Inter where there is no San Francisco. Three.js is vendored and
`assets/vendor/three.module.min.js` always ships with `three.core.min.js`.

`walk.ts` draws everything as ink dots whose size stands for shade: green on white by
day, light green on dark green at night. Two fingers bring the Earth closer. On the home page, scrolling walks the person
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
green measuring edge.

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
npm install      # once
npm start        # builds the scripts, then serves http://127.0.0.1:8123/
npm run check    # types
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

The five pages are generated. Everything runs from one command:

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

## Deployment

GitHub Pages via the `deploy.yml` workflow — push to `main` and the site
publishes automatically. The workflow checks and builds the TypeScript first; if that
fails, the live site stays as it was. Repository settings: Pages → Source → GitHub Actions.

## Notes

- Every script is TypeScript (MK's rule, 2027-01-01). No framework, and the only
  runtime dependency is the vendored Three.js.
- The scroll-reveal animation degrades safely: without JavaScript (or in a
  background tab where `IntersectionObserver` never fires) all content stays
  visible.
- `prefers-reduced-motion` disables the animation.
- The open panel is in the address (`work.html#octopus`, `work.html#p-01`), so it can be shared.
- Project data is built into the script, so there is no runtime `fetch` for it.
