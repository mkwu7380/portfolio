# Portfolio — session handoff

Read this first in a new session. It states what is built, what is verified,
what is still open, and the exact commands to run. Do not repeat the audits
that produced this file — they are already run, and their output is committed.

Repo: `mkwu7380/portfolio` · branch `main` · live: <https://mkwu7380.github.io/portfolio/>
Last known live commit: see `git log -1 origin/main`. Pinning a hash here went stale twice.

---

## 1. Run this first

```bash
cd /Users/macbookpro/project/portfolio
python3 tools/site/run_pipeline.py
```

For any visual change, also run `python3 tools/site/audit_style.py`. It renders the 5 pages in headless Chrome and checks them against the limits in `docs/STYLE-PLAN.md` §1. Exit 0 means pass.

`run_pipeline.py` runs the whole data chain and ends with a drift check. Expected output:

```
=== pipeline clean ===
```

Exit codes: `0` clean · `1` drift or a failed step · `2` the generator itself broke.

The individual steps, if you need just one:

| Command | Does |
|---|---|
| `python3 tools/site/scan_chronology.py` | Walks each catalogue project's roots on disk and Git, writes `assets/js/data/chronology-evidence.json` |
| `python3 tools/site/build_branch_tree.py` | Joins the CV + evidence + project catalogue into `assets/js/data/branch-tree.json` |
| `python3 tools/site/check_design.py` | Checks that the stylesheets keep to the tokens in `docs/DESIGN.md` |
| `python3 tools/site/check_drift.py` | Regenerates the five pages into a temp dir and diffs them against the committed files |
| `python3 tools/site/build_pages_v3.py` | Regenerates `index.html`, `work.html`, `about.html`, `contact.html`, `hire.html` in place |

`check_drift.py` exits `0` match, `1` drift (diff printed), `2` generator failed.
Run it after any edit to a generated page, and before every commit.

---

## 2. What is in the repo now

```
tools/site/
  run_pipeline.py          # entry point: scan -> build tree -> drift check
  scan_chronology.py       # dynamic evidence scanner (no hardcoded dates)
  build_branch_tree.py     # CV + evidence + catalogue -> branch tree
  check_design.py          # design system guard
  check_drift.py           # generator reproducibility guard
  build_pages_v3.py        # the page generator (self-contained)
  index.source.html        # the generator's single source
  source/
    master_cv.md           # frozen copy of the authoritative CV
    proof_points.md        # frozen copy of the project facts file
assets/ts/                 # every script, in TypeScript; data/projects.ts is generated
assets/js/data/
  projects.json            # the project catalogue (source of truth)
  chronology-evidence.json # generated: dates + basis + origin per project
  branch-tree.json         # generated: CV spine -> projects, with evidence (About page)
```

The generator is self-contained: `PORTFOLIO_ROOT` and `PORTFOLIO_SRC` are
environment overrides, so `check_drift.py` can regenerate into a scratch dir
without touching the working tree.

---

## 3. The walk (home page) and the career list (About)

MK approved the particle Earth with a particle person on 2026-12-30. It replaced the
globe, the project dial and the branch tree on the canvas. `assets/ts/walk.ts` runs
it on every page through `data-walk="home|work|about|contact"`; see README, Design.

`branch-tree.json` is still generated and still the source of the CV facts: the
generator prints it as "The whole path" on `about.html`, newest first. The short
texts at the home stops are written in `build_home()`.

---

### Work you can try (Home and Work)

MK asked on 2026-12-30 for professional experience first, better app screenshots and more
interaction than a list. `JOBS` and `OWN_DEMO` in the generator pair each job or project with
a demo in `assets/ts/play.ts`. The job demos are models of an idea in the CV: never add an
employer's screens, data or logo to them. Octopus and Hang Seng also show the whole system with
MK's parts in green (`SYSTEMS`, MK 2027-01-01): only what the CV says, and only public screens, or
others the employer and client allow. `hire.html` is a Chinese page for small businesses, left out of
the menu and sitemap because the other pages speak to employers. App screens in `assets/img/apps/` are plain captures
from `gaitflow-ship/AppStore/raw` and `travel-planner/AppStore/screenshots`; the phone is CSS.

---

## 4. Evidence rules (do not break these)

- **No estimated dates.** Every date in `branch-tree.json` carries a `basis`:
  `git-first-author-date` (7 nodes) or `earliest-own-file-mtime` (12 nodes).
  The mtime basis is a filesystem fallback, explicitly labelled as such — it is
  not a product lifetime.
- **Git dates are repository history, not product lifetime.** StepFlow's Git
  root `11b179e` is a re-init snapshot; its 425 commits span 2026-01-29 →
  2026-07-02. That describes the reconstructed repo, not when the app began.
- **Author date and committer date are separate** and both are recorded.
- **"Built over four years" is not supported** by Git or by the marketing
  material, and is not used anywhere on the site.
- **Upstream work stays attributed upstream.** Jellyfish is `Forget-C/Jellyfish`
  (upstream); the local environment setup and typed frontend service layer are
  MK's contribution. The scanner records `mk_commits` and `mk_first_author_date`
  separately from the repo's first date.
- **MK commits under several names** — `mkwu7380`, `wuchunkin`, `Michael Wu`,
  `mk@`. The scanner matches all of them.
- Nested Git repositories are scanned per-repo, never from the parent.
- Hermes/scratch paths with pre-2022 mtimes are false positives and are excluded.

---

## 5. Facts already established (do not re-audit)

- **5 projects** (count comes from `projects.json`; copy never hardcodes it), all with a lede, bullets and a stack.
- **Card order is the order of `projects.json`**, not the id. Ids are permanent, so TripFlow is `p-20` and sits second.
- **App Store links** come from the optional `store` field in `projects.json` (StepFlow and TripFlow have one).
- **CV:** 4 professional roles (Octopus/Appnovation, Hang Seng/GreenTomato,
  GreenTomato iOS, Movie6), 2 degrees, 3 personal projects, 3+ years (not 5).
- **Fourteen projects were removed** from the site (MK, 2026-12-30): ids 03, 06, 07, 08, 10,
  11, 12, 13, 14, 15, 16, 17, 18 and 19. The CV still names the AI assistant (03); the About
  page leaves it out through `OFF_SITE` in the generator. Ids are permanent, so do not reuse them. Their folders are untouched.
- **Frienture was removed** from the portfolio (MK, 2026-12-10). It is out of
  `projects.json`, the page source and the scanner's ROOTMAP. Ids are permanent,
  so `p-04` is retired, not reused. `~/project/frienture_ios/.git` is
  damaged: its pack has no `.idx`, and HEAD/config are missing. It was left
  untouched.
- The five pages are generated; `check_drift.py` was green before this commit.
  The stale copy lines in the builder (3 on Home, 1 on Contact) have been fixed.

---

## 6. Open work, in order

QA cleared on 2026-12-30: every demo and the phones at 1440 and 390 px, direct links to a
panel, the Contact form and copy values, the mobile menu, `sitemap.xml`.

1. **Contact clipboard write** is checked with a stubbed clipboard only. Press Copy
   once in a focused browser.
2. **`robots.txt` and `sitemap.xml` sit under `/portfolio/`**, and crawlers read
   `robots.txt` only at the host root. Submit the sitemap in Google Search Console.
3. **Script caching:** the scripts are one bundle with a stamp made from `assets/ts`, so
   there is no version number to bump by hand. Regenerate the pages after any TypeScript
   or CSS edit.

---

## 7. Constraints that are not negotiable

- White, near-black and pine green (MK, 2027-01-01). Never red or blue, no gradients, no box grids.
- Every script is TypeScript (MK, 2027-01-01).
- The person must look like a real, well-proportioned human (MK rejected a jointed figure).
- The animation serves the content. No second AI landing-page effect.
- Static and GitHub Pages compatible; the deploy workflow builds only the scripts. Three.js is vendored locally
  (`assets/vendor/three.module.min.js` + `three.core.min.js`, both must ship).
- Accessible and progressive: keyboard navigation, visible focus, reduced
  motion, a working no-WebGL path, direct-load support, browser Back/Forward,
  mobile behaviour, cross-page focus management.
- Without WebGL the home page still shows every stop as text.
- The CV PDF stays a 3-page A4 PDF.
- Social metadata uses the absolute GitHub Pages URL, plus a per-page canonical.
- Keep every catalogue project, the full CV facts, the real media and the accurate
  OSS/fork attribution.

---

## 8. Deploy

Push to `main` and let the Pages workflow run. It intermittently reports
`Found 0 artifact(s)` — that is transient. Re-dispatch rather than editing
the upload workflow:

```bash
gh workflow run deploy.yml --ref main
```

---

## 9. Ground rules for the next session

- Do not re-run the audits in §5 — they are settled and recorded here.
- Do not narrate progress state in words. Report the command, its output, and
  the artifact path. "Evidence is closed" is not a result.
- If a fact needs checking, check it with a command in the transcript.
- One place for each fact: the CV in `tools/site/source/`, the catalogue in
  `projects.json`, dates in `chronology-evidence.json`, the tree in
  `branch-tree.json`.
