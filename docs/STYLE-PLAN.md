# Style plan v2 (from the demolab `gemini-frontend-design` skill)

**Superseded on 2026-12-30** by the ink-dot design (see README, Design). The measured limits in section 1 still apply through `audit_style.py`, with four text sizes instead of three.

Source skill: `~/.hermes/projects/personal/research/demolab/skills/gemini-frontend-design/SKILL.md`
(not installed in any Hermes profile; read from the cloned repo).
Baseline: `main` @ `e0d39bd`, served locally, measured at 1440x900 on 2026-12-10.

**Status (2026-12-10):** option **A, Harbour stone** chosen. Steps 1–6 and the chip decision are done; step 7 (QA) is the gate below, run on every change.
`python3 tools/site/audit_style.py` PASS on all 4 pages: 2 families, 3 body sizes, 0 sub-13px text above the fold, 0 kickers, 0 `transition: all`, and every text token at or above 5.08:1.

Still open (struck items done):
- ~~Step 5, pinned tree stage~~. Done. On screens ≥960×620 with motion allowed, the section pins and scroll walks the 10 stages. Buttons, keys, drag and Back/Forward scroll the page to match. Labels sit on paper plates in sRGB, are clamped inside the canvas, and are de-overlapped per frame; a label that can't find a clear spot is dropped. Reduced motion, mobile and no-WebGL keep the unpinned section.
- ~~Step 6, asymmetric selected-work split~~. Done. The two App Store apps span the full measure (7/12 screenshot, 5/12 copy, title at h2 size); the next two sit at 7/12 and 5/12. No card boxes, each opens on an ink hairline. Stacks to one column under 1080px. The two architecture SVGs were recoloured to the Harbour palette and get a content-hash `?v=` from the generator.
- ~~Chip counts~~. Done (MK chose A). Home: platform pills fold into the stack line as plain words, and the foot stack list is one muted line, so 0 rendered chips. Work keeps its platform pills beside the platform filter. The old 33/19/7 figure came from a class-name regex that counted hidden fallback markup; `audit_style.py` now counts rendered, non-interactive rounded boxes and fails Home above 0.
- **Em-dashes.** The ones left are in CV text and project titles, which stay verbatim, plus the `<title>` separator.

---

## 1. Audit: current site against the skill's checklist

All numbers come from the rendered DOM (computed styles) or from grep over the committed HTML/CSS.

| Rule (skill section) | Limit | index | work | about | contact |
|---|---|---|---|---|---|
| Font families (§1) | at most 2 | 3 | 3 | 3 | 3 |
| Distinct body sizes below hero (§1) | at most 3 | **14** | 9 | **15** | 11 |
| Text under 13px above the fold (§1) | 0 | 17 | 22 | 14 | 18 |
| `<h1>` width / layout (§2) | full width, not a split | 43% | 43% | 43% | 43% |
| `.kicker` / `.eyebrow` before headings (§4) | 0 | 4 | 1 | 6 | 4 |
| Numbered kickers (`01 / CAREER`) (§4) | 0 | 1 | 0 | 4 | 0 |
| Decorative chips/tags (§4) | 0 | stack tags in panel | 0 | 5 | 0 |
| Em-dashes in page (§4, generated copy only) | 0 | 32 | 46 | 23 | 14 |
| `transition: all` (§3) | 0 | 1 in CSS | | | |

What the audit found:
- **Palette.** The palette is paper `#f7f5f0` with burnt sienna `#b4431f`. The skill names this exact pairing ("warm beige or cream paired with rust/terracotta") as the default reflex to avoid unless the brief asks for it.
- **Typography.** There are three families: Newsreader serif, Inter and IBM Plex Mono. Mono is the most-used family (81 text nodes on Home, 177 on Work), and most of it sits in 9–11.5px all-caps micro-labels.
- **Contrast.** `--ink-4` `#9c9789` on paper measures **2.68:1**, which fails WCAG AA 4.5:1. It is used for meta text.
- **Opening screen.** The hero is the split template: the name `<h1>` spans 43% of the width and media sits beside it.
- **Career tree section.** The heading "Ten stages, one tree" is a spec headline, and its lede describes the design to the reader ("The words are written on the tree"), which the skill calls a fourth-wall comment. Canvas labels ("Octopus Cards Limited · Sep 2024 - Jun 2026") overlap the particle sphere. The readout panel is a bordered card holding 11–13px text and stack chips.

What already passes: the transition timings (`.17s` crossfade, transform/opacity only), the reduced-motion path, the no-WebGL fallback, the single-line desktop nav, and the `1`–`6` markers in the panel. Those markers are a real index tied to the leaf clusters on the tree, so they are not decoration.

---

## 2. Direction

The skill classes a portfolio as **hero-earned**. MK's brief is that the globe *is* the home page and each stop breaks into particles that become CV, then projects. The skill pattern that fits is:

> **Centered monumental headline + wide interactive stage** (§2): a full-width display `<h1>`, at most 25 words of supporting copy and one action, rising above a wide (80–100%) interactive stage that is visible above the fold.

Applied here:
- **Opening screen.** The name is set in full-width display type (`clamp(3.5rem, 7.5vw, 8rem)`, line-height 0.95, tracking -0.03em). Under it sits one line naming the role and the city, then one action (`View the work`). Below that, the globe fills 80–100% of the width and bleeds behind a borderless header to `y = 0`. The header gains a surface and a hairline once the page scrolls.
- **CV tree as a pinned scroll stage** (§3, "content-driven scroll moments"). The globe pins and scroll steps through the 10 stages in `branch-tree.json`. Each step peels particles into that stage's branch, writes the role on the canopy, and grows twigs to its projects. Arrow keys, the dial and the deep link keep working. With reduced motion or without WebGL, the same content renders as a static ordered list: 10 stages, each with its bullets and its projects.
- **Below the stage.** Pacing alternates: an asymmetric editorial split for selected work, a focused reading block for the focus areas, then the footer. No generic three-column card rows.

---

## 3. Palette and type options (decision needed)

The skill says to honour explicit style requests. "Light editorial, paper/ink, sienna" was your earlier spec, and this plan is a *new* style, so the identity itself is the choice to make.

Contrast is the measured WCAG ratio against each option's background.

**A. Harbour stone (recommended)**
- Palette: bg `#f2f3f1` cool stone, ink `#101418`, muted `#525b66`, accent `#1f4fd1` harbour blue.
- Contrast: ink 16.6, muted 6.19, faint 4.25, accent 6.09.
- Type: one neo-grotesk sans across weights for display and body, plus mono kept **only** for code and stack strings. That is 2 families.
- Why: the subject is a Hong Kong engineer, so the cues are architectural stone, harbour water and glass. It moves away from the beige-and-rust reflex.

**B. Night harbour**
- Palette: bg `#0b1620`, ink `#e9eef2`, muted `#9db0bf`, accent `#f0b23a` amber.
- Contrast: ink 15.6, muted 8.17, faint 5.6, accent 9.68.
- Type: same as A.
- Why: the globe's particles read best on dark, like city lights on the water. The risk is that a dark CV site is harder to print or skim.

**C. Keep paper, refine**
- Palette: bg `#f7f5f0` (unchanged), ink `#16150f`, muted `#5c584c`, accent `#2f4a3c` forest.
- Contrast: ink 16.8, muted 6.52, faint 4.89, accent 8.9.
- Type: Newsreader and Inter, with mono dropped and `tabular-nums` used instead. That is 2 families.
- Why: the smallest change, keeping today's identity. It is still the beige base the skill warns about.

Every option keeps all text at or above 4.25:1, and body/muted text at or above 4.5:1. That fixes the 2.68:1 `--ink-4` failure.

---

## 4. System rules (apply in every option)

- **Type scale tokens** (3 body steps, with the hero `<h1>` and wordmark exempt):
  - `--text-h2: clamp(2rem, 3.6vw, 3.25rem)`
  - `--text-body: 1.0625rem` (17px)
  - `--text-sm: 0.875rem` (14px)
  - `<h3>`, buttons and labels differ by weight and colour only. Nothing goes below 13px above the fold.
- **Wordmark** larger than the nav links. Nav links go from 12px mono caps to 15px sentence case.
- **Remove** every `.kicker`/`.eyebrow` and the `01 / CAREER` prefixes. Sections start at `<h2>`.
- **Stack chips** become one plain muted line: "Swift, iOS, React JS, Node.js".
- **Panel** loses the card border and uses surface tint plus a hairline. No cards inside cards.
- **One primary CTA per section.** Work filters become a segmented control, not separate bordered buttons.
- **Copy:**
  - Headings lead with what the reader gets, not the count. For example, "Ten stages, one tree" becomes "How the work grew".
  - Delete the copy that describes the design.
  - Remove em-dashes from *generated* copy. CV text and project titles stay verbatim.
- **Motion:**
  - 140–240ms, `cubic-bezier(0.22, 1, 0.36, 1)`, transform/opacity/clip-path only.
  - Replace the single `transition: all`.
  - No idle bobbing. The globe's slow auto-rotate stops under reduced motion.
- **Canvas labels:** collision-checked against the sphere silhouette, with a paper halo behind text so a label is never set on top of particles.

---

## 5. Implementation order (each step ends with `check_drift.py` = 0)

All page edits go through `tools/site/build_pages_v3.py` / `index.source.html`. Generated HTML is never hand-edited.

1. **Tokens.** Write the new `:root` palette and type scale and the font `<link>`. Delete unused families. Bump the CSS query string.
2. **Chrome.** Header (borderless over the hero, separated on scroll), wordmark, nav sizing, footer.
3. **De-clutter pass across all 4 pages.** Kickers, numbered prefixes, chips, card borders, em-dashes in generated copy, `transition: all`.
4. **Opening screen.** Full-width `<h1>` with the globe stage bleeding to `y = 0`.
5. **Pinned tree stage.** Wire scroll steps to `branch-tree.json` stages, fix label collisions, and keep keyboard, dial, deep-link and fallback parity. Bump `globe-scene.js?v=`.
6. **Below-the-fold pacing.** Selected work as an asymmetric split, focus areas as a reading block.
7. **QA gate** (skill §5):
   - Screenshots at 1440x900, both the opening viewport and scrolled sections, plus 390x844 mobile.
   - Re-run the audit table in §1. Target every cell at the limit.
   - Run `check_drift.py`.
   - Deploy, then verify live.

Step 7's audit becomes `tools/site/audit_style.py`, so the table above can be regenerated rather than re-measured by hand.
