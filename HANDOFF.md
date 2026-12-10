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

For any visual change, also run `python3 tools/site/audit_style.py`. It renders the 4 pages in headless Chrome and checks them against the limits in `docs/STYLE-PLAN.md` §1. Exit 0 means pass.

`run_pipeline.py` runs the whole data chain and ends with a drift check. Expected output:

```
=== pipeline clean ===
```

Exit codes: `0` clean · `1` drift or a failed step · `2` the generator itself broke.

The individual steps, if you need just one:

| Command | Does |
|---|---|
| `python3 tools/site/scan_chronology.py` | Walks the 19 project roots on disk and Git, writes `assets/js/data/chronology-evidence.json` |
| `python3 tools/site/build_branch_tree.py` | Joins the CV + evidence + project catalogue into `assets/js/data/branch-tree.json` |
| `python3 tools/site/check_drift.py` | Regenerates the four pages into a temp dir and diffs them against the committed files |
| `python3 tools/site/build_pages_v3.py` | Regenerates `index.html`, `work.html`, `about.html`, `contact.html` in place |

`check_drift.py` exits `0` match, `1` drift (diff printed), `2` generator failed.
Run it after any edit to a generated page, and before every commit.

---

## 2. What is in the repo now

```
tools/site/
  run_pipeline.py          # entry point: scan -> build tree -> drift check
  scan_chronology.py       # dynamic evidence scanner (no hardcoded dates)
  build_branch_tree.py     # CV + evidence + catalogue -> branch tree
  check_drift.py           # generator reproducibility guard
  build_pages_v3.py        # the four-page generator (self-contained)
  index.source.html        # the generator's single source
  source/
    master_cv.md           # frozen copy of the authoritative CV
    proof_points.md        # frozen copy of the project facts file
assets/js/data/
  projects.json            # the 19-project catalogue (source of truth)
  projects.js              # hand-maintained ES module (see §6, item 3)
  chronology-evidence.json # generated: dates + basis + origin per project
  branch-tree.json         # generated: CV spine -> projects, with evidence
```

The generator is self-contained: `PORTFOLIO_ROOT` and `PORTFOLIO_SRC` are
environment overrides, so `check_drift.py` can regenerate into a scratch dir
without touching the working tree.

---

## 3. The branch tree (the next feature)

**Goal.** The globe becomes the centre of the home page. Activating a node
makes particles peel off the sphere and grow into a tree-like branch that
shows the matching CV fact, then the projects that follow it. The 3D must
change visible content, focus, URL/state and the next action — it must not be
decoration.

**The data contract already exists.** `assets/js/data/branch-tree.json`:

```jsonc
{
  "stages": [ { "id": "stage-6", "kind": "role", "role": "Software Developer, Octopus Cards Limited (...)",
                "since": "2024-09", "until": "2026-06", "bullets": [...], "skills": [...] } ],
  "nodes":  [ { "i": "01", "t": "StepFlow — Gait & Activity App", "since": "2026-01-29",
                "basis": "git-first-author-date", "stage": "stage-6", "link": "date-overlap",
                "evidence": { "repo": "gaitflow", "commits": 425, "origin": "..." } } ]
}
```

`kind` is one of `education`, `role`, `personal`, `ownwork`.
`link` records *why* a node sits under a stage — `cv-named` (the CV names it),
`date-overlap` (its verified start date falls inside that role), or
`after-employment` (own work started after the last employment anchor).
`ownwork` is a derived anchor, not a CV section; it exists so uncredited 2026
work is not mis-attributed to a CV personal project.

**Current spine (10 stages):** BSc York 2018-2021 → MSc City 2021-2022 →
Movie6 → iOS Developer, GreenTomato 2023-04 → Hang Seng 2023-08 →
Octopus Cards 2024-09 → three CV personal projects (2026 - Present) →
*Own work since leaving Octopus Cards Limited*.

**Current split:** 3 `cv-named`, 6 `date-overlap`, 10 `after-employment`.
All 19 nodes carry a verified date; 0 undated.

**Where the rendering work starts.** `assets/js/globe-scene.js` already exposes
`onTurn()` / `onSettled()` / `tweenTo()`. `assets/js/own-projects.js` drives the
19-node outer-ring dial, the readout, the crossfade, the deep link
(`work.html#p-XX`), keyboard stepping and the no-WebGL fallback. The dial is
the interim implementation — the branch tree replaces it, and the dial state
should become the branch state rather than being thrown away.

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

- **19 projects**, all with a lede, 3 bullets and a stack.
- **CV:** 4 professional roles (Octopus/Appnovation, Hang Seng/GreenTomato,
  GreenTomato iOS, Movie6), 2 degrees, 3 personal projects, 3+ years (not 5).
- **EveryCompanyClaw**'s real source is `~/project/hermes/projects/company/site`
  (git, 4 commits, 2026-11-09). `~/project/openclaw/personal` is only a
  job-hunter backup mirror — do not use it.
- **Mesh Avatar** lives at `~/project/mesh-avatar-studio`.
- **Frienture** is canonically two repos: `frienture` (web front end, intact,
  11 commits 2021-06-02 → 06-19, origin `wuchunkin/frienture`) and
  `frienture_ios` (iOS client). The iOS `.git` has lost `HEAD`, `config` and the
  older objects; `scan_chronology.py` reads its 4 surviving commits
  (2023-10-03 → 12-18) from a temp copy and records them as `partial`. The
  date comes from the intact web repo only. `frienture/frienture_ios` and
  `frienture/StudioProjects` do not exist. Repair of the iOS repo is MK's call
  (its GitHub remote, if any, is not recorded locally).
- The four pages are generated; `check_drift.py` was green before this commit.
  The stale copy lines in the builder (3 on Home, 1 on Contact) have been fixed.

---

## 6. Open work, in order

1. **Build the particle-fork tree on the globe.** Use `branch-tree.json` as the
   data source. The branch must carry content, not motion.
2. **Make the globe the home page's centre** — currently `index.html` is
   hero → CV timeline → dial → selected → focus. The target is a globe-first
   home, with the CV tree hanging off it. Keep the four-page structure.
3. **Generate `assets/js/data/projects.js` from `projects.json`.** It is still
   hand-maintained; two copies of the same data is how drift happens. Write it
   from the same pipeline so there is one source of truth.
4. **Rewrite the Home section in the generator**, not in `index.html`. Edit
   `tools/site/build_pages_v3.py` (and `index.source.html` where it feeds the
   builder), regenerate, then confirm `check_drift.py` is green.
5. **Second QA not yet cleared:** Work list mode / sort / direct-load URL
   restore / empty state; About simulator (only 4 of 8 routes tested);
   Contact clipboard write (needs a focused browser); mobile nav bleed-through;
   `sitemap.xml` existence; Contact lede drift.
6. **Bump the dynamic-import query** whenever `globe-scene.js` changes
   (`./globe-scene.js?v=N`) — Pages caches modules for 600 s and will serve a
   stale module otherwise.

---

## 7. Constraints that are not negotiable

- Light editorial identity: paper surfaces, ink typography, serif display type,
  mono labels, hairline rules, restrained sienna/forest/slate accents.
- The animation serves the content. No second AI landing-page effect.
- Static, buildless, GitHub Pages compatible. Three.js is vendored locally
  (`assets/vendor/three.module.min.js` + `three.core.min.js`, both must ship).
- Accessible and progressive: keyboard navigation, visible focus, reduced
  motion, a working no-WebGL path, direct-load support, browser Back/Forward,
  mobile behaviour, cross-page focus management.
- Without WebGL the home page still lists all 19 projects.
- The CV PDF stays a 3-page A4 PDF.
- Social metadata uses the absolute GitHub Pages URL, plus a per-page canonical.
- Keep all 19 projects, the full CV facts, the real media and the accurate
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
