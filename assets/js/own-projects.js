/* Portfolio — the CV tree
 *
 * The globe indexes the whole career. Ten stage anchors ring the sphere;
 * the one facing the camera is the selected stage, and its tree grows out
 * of the planet — the trunk is the role, a leaf cluster per CV bullet, and
 * a twig per project, each twig ending in a tip node.
 *
 * The CV beside the globe is the same tree in words. It is rendered by the
 * generator from branch-tree.json, so every stage, every bullet and every
 * project link is in the HTML before this module runs. This file never
 * writes that text: it only moves a highlight along it as the globe turns,
 * which keeps the two from ever disagreeing and leaves the section fully
 * readable without JavaScript or WebGL.
 *
 * The anchors are a selector, not a map — every project here was built in
 * Hong Kong, so pinning them to coordinates would either stack ten pins on
 * one city or invent offices that never existed.
 */

/* The catalogue and the career data are generated files, so they ride the
 * same cache stamp as the code that reads them: a stale branch-tree.js would
 * put old bullets on the tree and old dates in the card. */
const STAMP = new URL(import.meta.url).searchParams.get('v') || '';
const Q = STAMP ? `?v=${STAMP}` : '';
const projectData = await import(`./data/projects.js${Q}`);
const treeData = await import(`./data/branch-tree.js${Q}`);
const PROJECTS = projectData.PROJECTS;
const projectCategories = projectData.CATEGORIES;
const projectPlatforms = projectData.PLATFORMS;
const STAGES = treeData.STAGES;
const nodesForStage = treeData.nodesForStage;

/** The projects under a stage, in the order the tree draws its twigs. */
const projectsOf = (stageId) =>
  nodesForStage(stageId).map((n) => {
    const p = PROJECTS.find((x) => x.i === n.i);
    return p ? { ...p, node: n } : null;
  }).filter(Boolean);

export async function initOwnProjects() {
  const stage = document.getElementById('globeStage');
  if (!stage) return;

  const spine = document.getElementById('careerSpine');
  if (!spine) return;

  // The static CV, one element per stage, in document order.
  const rows = Array.from(spine.querySelectorAll('.spine-stage'));
  if (rows.length !== STAGES.length) return;

  const fallback = document.getElementById('globeFallback');
  const col = stage.parentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scene = null;

  let current = -1;
  let lastIndex = 0;
  let currentProject = -1;

  /* ------------------------------------------------------------- readout
   * The stage the globe has settled on is the row the reader's eye is on.
   * Auto-advance moves the highlight but never scrolls the page — the
   * reader's place is theirs. Deliberate navigation does scroll, because
   * there the reader asked to go somewhere. */
  function paint(i, opts) {
    if (!STAGES[i]) return;
    current = i;
    currentProject = -1;

    rows.forEach((row, k) => {
      const on = k === i;
      row.classList.toggle('is-current', on);
      if (on) row.setAttribute('aria-current', 'true');
      else row.removeAttribute('aria-current');
    });

    // An open card owns the highlight for as long as it is open: repainting
    // the stage must not quietly drop the branch the reader is reading.
    if (selected !== null) {
      currentProject = selected;
      if (scene) scene.highlightProject(selected);
      markLit(selected);
    }

    fillCv(i);
    // A project card and the stage card would sit on top of each other: the
    // project is the more specific thing the reader asked for, so the stage
    // card steps aside until it closes.
    if (scene) showCv(selected === null);
    if (opts && opts.scroll) showRow(i, true);
  }

  /* Bring a stage into view. On a wide screen the CV is its own scroll
   * column beside the pinned globe, so this moves that column and not the
   * page. Below that breakpoint the column is normal flow, and the page
   * scrolls as usual. */
  function showRow(i, smooth) {
    const row = rows[i];
    if (!row) return;
    const scrollable = spine.scrollHeight - spine.clientHeight > 4;
    if (!scrollable) {
      row.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
      return;
    }
    const rb = row.getBoundingClientRect();
    const sb = spine.getBoundingClientRect();
    const delta = rb.top - sb.top - 8;
    if (Math.abs(delta) < 4) return;
    spine.scrollTo({
      top: spine.scrollTop + delta,
      behavior: (smooth && !reduced) ? 'smooth' : 'auto',
    });
  }

  /** Mark the project row the reader has selected, if any. */
  function markLit(k) {
    spine.querySelectorAll('.gr-twig.is-lit').forEach((n) => n.classList.remove('is-lit'));
    if (k < 0 || !rows[current]) return;
    const li = rows[current].querySelector('.gr-twig[data-proj="' + k + '"]');
    if (li) li.classList.add('is-lit');
  }

  /* ------------------------------------------------------- project panel
   * A project node is an address, not a departure. Selecting one opens the
   * project here — the card is filled from the same projects.json the work
   * page cards are generated from, so the two cannot disagree, and the row
   * keeps its href so a reader without JS still lands on the full case
   * study.
   *
   * The card is anchored at the node's own screen point and clamped inside
   * the globe column. When there is no node on screen — no WebGL, a narrow
   * column, a stage whose tree is still growing — the same element docks
   * under the canvas instead, so the content is never lost. */
  const panel = document.getElementById('projPanel');
  const pEl = panel && {
    num: panel.querySelector('.pp-num'),
    cat: panel.querySelector('.pp-cat'),
    title: panel.querySelector('.pp-title'),
    plat: panel.querySelector('.pp-plat'),
    tag: panel.querySelector('.pp-tag'),
    lede: panel.querySelector('.pp-lede'),
    points: panel.querySelector('.pp-points'),
    stack: panel.querySelector('.pp-stack'),
    more: panel.querySelector('.pp-more'),
  };

  /* ------------------------------------------------------------- CV card
   * The tree carries the CV in words — role at the crown, a number on each
   * bullet cluster, a name at each twig. The long text cannot live in a
   * sprite, so it floats beside the crown as a card, and follows it as the
   * globe turns. Same stage records as the printed spine, so the card, the
   * tree and the no-WebGL fallback always say the same thing. */
  const cvCard = document.getElementById('cvCard');
  const cEl = cvCard && {
    kind: cvCard.querySelector('.cv-kind'),
    period: cvCard.querySelector('.cv-period'),
    role: cvCard.querySelector('.cv-role'),
    points: cvCard.querySelector('.cv-points'),
    skills: cvCard.querySelector('.cv-skills'),
    foot: cvCard.querySelector('.cv-foot'),
  };
  const KIND_LABEL = {
    education: 'Education', role: 'Role', personal: 'Personal', ownwork: 'Own work',
  };
  let cvOn = false;         // the card is only shown once the tree can carry it
  let cvRaf = 0;

  function fillCv(i) {
    const s = STAGES[i];
    if (!cEl || !s) return;
    cEl.kind.textContent = KIND_LABEL[s.kind] || s.kind || '';
    cEl.period.textContent = s.period || '';
    cEl.role.textContent = s.role || '';
    cEl.points.textContent = '';
    (s.bullets || []).forEach((b) => {
      const li = document.createElement('li');
      li.textContent = b;
      cEl.points.appendChild(li);
    });
    cEl.skills.textContent = '';
    (s.skills || []).forEach((k) => {
      const span = document.createElement('span');
      span.textContent = k;
      cEl.skills.appendChild(span);
    });
    const n = projectsOf(s.id).length;
    cEl.foot.textContent = n
      ? n + (n === 1 ? ' project on this branch' : ' projects on this branch')
      : 'No projects on this branch';
  }

  /* Park the card beside the crown. It is read every frame rather than
   * measured once: the tree turns with the globe, so the crown moves, and a
   * card anchored to where the crown used to be reads as a stray panel. */
  function placeCv() {
    if (!cvCard || !scene || !cvOn) return;
    const cb = col.getBoundingClientRect();
    // Too narrow to sit beside anything: the card becomes a block under the
    // globe, where the crown cannot reach it.
    if (cb.width < 800) {
      cvCard.classList.add('is-docked');
      cvCard.style.transform = '';
      return;
    }
    const anchor = scene.stageAnchor(scene.getStage());
    cvCard.classList.remove('is-docked');
    if (!anchor) { cvCard.style.transform = ''; return; }

    const w = cvCard.offsetWidth;
    const h = cvCard.offsetHeight;
    if (!w || !h) return;
    const cy = anchor.y - cb.top;
    // Pinned to the right edge — the globe is drawn left of centre for this
    // reason — and tracking the crown only vertically. A card that also
    // jumped left and right with every turn read as noise.
    const x = Math.max(10, cb.width - w - 20);
    let y = cy - h * 0.42;
    // Clamp to the canvas, not the column: the column also holds the caption
    // and the stage controls, and the card must never sit on top of them.
    const floor = Math.min(cb.height, stage.offsetHeight);
    y = Math.max(10, Math.min(y, floor - h - 10));
    cvCard.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
  }

  // The card is only re-placed while the section is on screen: an rAF loop
  // that measures layout on every frame is expensive on phones, and the card
  // cannot move while the tree it belongs to is scrolled out of sight.
  let cvInView = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { cvInView = entry.isIntersecting; },
      { rootMargin: '240px' }).observe(col);
  }

  function cvLoop() {
    cvRaf = requestAnimationFrame(cvLoop);
    if (cvInView) placeCv();
  }

  function showCv(on) {
    if (!cvCard) return;
    cvOn = !!on;
    cvCard.hidden = !cvOn;
    if (cvOn && !cvRaf) cvRaf = requestAnimationFrame(cvLoop);
    if (!cvOn && cvRaf) { cancelAnimationFrame(cvRaf); cvRaf = 0; }
  }

  let selected = null;      // index into the current stage's projects
  let settleRaf = 0;
  let settleUntil = 0;      // how long the card may wait for its node

  const CAT_LABEL = {};
  (projectCategories || []).forEach((c) => { CAT_LABEL[c.key] = c.label; });
  const PLAT_LABEL = {};
  (projectPlatforms || []).forEach((x) => { PLAT_LABEL[x.key] = x.label; });

  function fillPanel(p) {
    if (!pEl || !p) return;
    pEl.num.textContent = 'p-' + p.i;
    pEl.cat.textContent = (p.c || []).map((k) => CAT_LABEL[k] || k).join(' · ');
    pEl.title.textContent = p.t;
    if (pEl.plat) {
      pEl.plat.textContent = '';
      (p.p || []).forEach((k) => {
        const s = document.createElement('span');
        s.textContent = PLAT_LABEL[k] || k;
        pEl.plat.appendChild(s);
      });
    }
    pEl.tag.textContent = p.tag || '';
    pEl.lede.textContent = p.l || '';
    pEl.points.textContent = '';
    (p.b || []).forEach((b) => {
      const li = document.createElement('li');
      li.textContent = b;
      pEl.points.appendChild(li);
    });
    pEl.stack.textContent = '';
    (p.g || []).forEach((g) => {
      const s = document.createElement('span');
      s.textContent = g;
      pEl.stack.appendChild(s);
    });
    pEl.more.setAttribute('href', 'work.html#p-' + p.i);
  }

  /** Sit the card on the node, or dock it when there is no node to sit on. */
  function placePanel() {
    if (!panel || selected === null || !col) return;

    /* With no globe the column is a notice strip above the CV, so a card
     * docked there would open far from the row that was clicked. It goes
     * into the stage row itself instead: the row expands into the project. */
    const host = !scene ? rows[current] : col;
    if (host && panel.parentElement !== host) host.appendChild(panel);

    /* A card opened from a CV row on a stage the globe has not reached yet
     * has no node to sit on for a second: the globe has to turn, then the
     * tree has to grow. Rather than show the card docked and then jerk it
     * onto the node, it waits — invisible but rendered, so it can be
     * measured — and appears where it belongs. If the node never turns up,
     * the wait expires and the docked layout is the fallback.
     *
     * Waiting is only worth it where anchoring is actually possible: the
     * column has to be the card's containing block. When the layout has
     * stacked, nothing will ever anchor it, so it docks and shows at once
     * instead of vanishing for two seconds. */
    const mayWait = !!scene && panel.offsetParent === col && performance.now() < settleUntil;

    const dock = (waiting) => {
      panel.classList.add('is-docked');
      panel.classList.remove('is-above');
      panel.classList.toggle('is-waiting', !!waiting && mayWait);
      panel.style.left = panel.style.top = '';
      panel.style.removeProperty('--pp-origin');
    };
    if (!scene) { dock(false); return; }
    if (typeof scene.treeVisible === 'function' && !scene.treeVisible()) { dock(true); return; }
    const anchor = scene.tipAnchor(scene.getStage(), selected);
    if (!anchor) { dock(true); return; }

    // The card is absolutely positioned inside the globe column, so it can
    // only be anchored if the column is actually its containing block. The
    // column is sticky on a wide screen and static once it stacks (and
    // static again under .is-flat) — a static column hands the card to the
    // whole <section>, and the card lands somewhere unrelated. Measure it
    // rather than re-deriving the breakpoints here.
    if (panel.offsetParent !== col) { dock(false); return; }

    const cb = col.getBoundingClientRect();
    if (!cb.width || cb.width < 300) { dock(false); return; }
    panel.classList.remove('is-docked', 'is-waiting');

    const pw = panel.offsetWidth;
    const ph = panel.offsetHeight;
    if (!pw || !ph) return;

    const px = anchor.x - cb.left;      // node, in column space

    // Horizontally the card stays inside the globe column, so it never
    // covers the CV text beside it.
    let left = px - 28;
    left = Math.max(4, Math.min(left, cb.width - pw - 4));

    /* Vertically it only has to stay on screen. A project card is nearly as
     * tall as the column, so clamping it to the column would leave nowhere
     * to sit and it would end up on top of the node it came from. Clamping
     * to the viewport lets it hang over the page margin instead, and the
     * arrow keeps saying which node it belongs to. */
    const nodePageY = anchor.y;
    let top = nodePageY + 18;                                   // prefers below
    let above = false;
    if (top + ph > window.innerHeight - 10) {
      const over = nodePageY - ph - 18;
      if (over >= 10) { top = over; above = true; }
      else top = Math.max(10, window.innerHeight - ph - 10);
    }
    panel.classList.toggle('is-above', above);
    panel.style.left = left + 'px';
    panel.style.top = (top - cb.top) + 'px';
    // Grow out of the node, not out of the card's own centre.
    panel.style.setProperty('--pp-origin', (px - left) + 'px ' + (nodePageY - top) + 'px');
    // The arrow follows the node along the card's edge.
    const arrowX = Math.max(10, Math.min(px - left - 6, pw - 22));
    panel.style.setProperty('--pp-arrow', arrowX + 'px');
  }

  /* A tree takes ~1.5s to grow after a stage turns, so the node a reader
   * just clicked may not be measurable yet (or the stage it belongs to may
   * still be turning into place). Re-place for a couple of seconds rather
   * than snapping to the docked layout and jumping afterwards. */
  function settlePosition() {
    settleUntil = performance.now() + 2600;
    if (settleRaf) return;
    const until = settleUntil;
    const tick = () => {
      settleRaf = 0;
      if (selected === null || !panel || panel.hidden) return;
      placePanel();
      if (performance.now() < until) settleRaf = requestAnimationFrame(tick);
      else {
        // The wait is over. If the node never arrived, stop hiding the card
        // and let it read as the docked block it now is.
        panel.classList.remove('is-waiting');
        placePanel();
      }
    };
    settleRaf = requestAnimationFrame(tick);
  }

  function setExpanded(li, on) {
    if (!li) return;
    const a = li.querySelector('a');
    if (a) a.setAttribute('aria-expanded', on ? 'true' : 'false');
    li.classList.toggle('is-open', on);
  }

  function openProject(k, opts) {
    const projects = projectsOf(stageId(current));
    const p = projects[k];
    if (!p || !panel) return;
    spine.querySelectorAll('.gr-twig.is-open').forEach((n) => setExpanded(n, false));
    selected = k;
    currentProject = k;
    if (scene) { scene.highlightProject(k); scene.setAuto(false); }
    markLit(k);
    setExpanded(rows[current] && rows[current].querySelector('.gr-twig[data-proj="' + k + '"]'), true);
    fillPanel(p);
    panel.hidden = false;
    showCv(false);
    placePanel();
    settlePosition();
    if (!(opts && opts.silent)) {
      writeHash(current, p.i, 'push');
      if (opts && opts.focus) {
        const close = panel.querySelector('.pp-close');
        if (close) close.focus({ preventScroll: true });
      }
    }
  }

  function closeProject(opts) {
    if (selected === null) return;
    const wasSelected = selected;
    selected = null;
    currentProject = -1;
    if (panel) panel.hidden = true;
    spine.querySelectorAll('.gr-twig.is-open').forEach((n) => setExpanded(n, false));
    if (scene) {
      scene.highlightProject(-1);
      // The tour stays stopped. It was stopped when the reader first took
      // hold, and resuming it here would drag the stage out from under them
      // the moment they closed a card.
    }
    markLit(-1);
    showCv(!!scene);
    if (!(opts && opts.silent)) writeHash(current, '', 'replace');
    if (opts && opts.restoreFocus) {
      const li = rows[current] && rows[current].querySelector('.gr-twig[data-proj="' + wasSelected + '"]');
      const a = li && li.querySelector('a');
      if (a) a.focus({ preventScroll: true });
    }
  }

  if (panel) {
    const close = panel.querySelector('.pp-close');
    if (close) close.addEventListener('click', () => closeProject({ restoreFocus: true }));
    panel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); closeProject({ restoreFocus: true }); }
    });
    // Escape closes from anywhere in the section, not only inside the card.
    spine.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || selected === null) return;
      e.preventDefault();
      closeProject({ restoreFocus: true });
    });
  }

  paint(0);

  /* A project row opens its card in place. This is wired before the globe is
   * attempted, because it is the whole story without WebGL — there the CV is
   * the only index and the card is the only way to open a project. */
  function wireRows() {
    spine.querySelectorAll('.gr-twig').forEach((li) => {
      const k = Number(li.dataset.proj);
      const row = li.closest('.spine-stage');
      const a = li.querySelector('a');

      // Hovering a row lights that branch in the 3D tree, and marks the row
      // the same way the arrow keys do, so the two agree on what is lit.
      li.addEventListener('mouseenter', () => {
        if (selected !== null) return;
        if (!row || !row.classList.contains('is-current')) return;
        currentProject = k;
        if (scene) scene.highlightProject(k);
        markLit(k);
      });
      li.addEventListener('mouseleave', () => {
        if (selected !== null) return;
        currentProject = -1;
        if (scene) scene.highlightProject(-1);
        markLit(-1);
      });

      if (!a) return;
      a.addEventListener('click', (e) => {
        // A modified click is a request for the real page — a new tab, the
        // full case study. Only a plain click opens in place.
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        if (e.defaultPrevented) return;
        e.preventDefault();
        take();
        const idx = STAGES.findIndex((s) => s.id === (row && row.dataset.stage));
        if (idx >= 0 && idx !== current) {
          // With a globe, turn it to the row's stage so the node the card
          // belongs to exists. Without one there is no stage to select, so
          // only the bookkeeping moves — no highlight promising a tree.
          if (scene) goTo(idx); else current = idx;
        }
        openProject(k, { focus: true });
      });
    });
  }
  wireRows();

  /* --------------------------------------------------------- no-WebGL UI
   * The globe needs a canvas; the CV does not. With no scene the spine is
   * already the complete index, so all this has to do is hide the canvas
   * and say why it is empty. */
  function fallbackMode() {
    stage.hidden = true;
    stage.setAttribute('aria-hidden', 'true');
    if (fallback) fallback.hidden = false;
    const hint = col && col.querySelector('.globe-hint');
    if (hint) hint.hidden = true;
    spine.classList.add('is-static');
    // No globe means no selected stage, so nothing should look selected —
    // a highlight would promise a tree that is not there.
    rows.forEach((row) => {
      row.classList.remove('is-current');
      row.removeAttribute('aria-current');
    });
    // The globe column had nothing to hold; give the CV the full width.
    const grid = spine.closest('.own-grid');
    if (grid) grid.classList.add('is-flat');
  }

  /* -------------------------------------------------------- deep linking
   * A stage is addressable: index.html#stage-6 opens on that stage, and
   * Back returns to wherever the reader was before.
   *
   * Deliberate navigation (the arrows, a key press) pushes a history
   * entry, so Back steps back through the stages the reader chose. The
   * globe's own idle advance and a drag replace the entry instead, because
   * those are the globe moving on its own and should not fill the history
   * with stages nobody picked. */
  const stageId = (i) => (STAGES[i] && STAGES[i].id) || '';

  /* A stage is addressable, and so is a project within it:
   *   #stage-6        the stage
   *   #stage-6/p-14   the stage, with project 14 open
   * A bare #p-14 is not usable on this page: the Selected section already
   * gives p-01..p-03 to its own cards. */
  function readHash() {
    const raw = (window.location.hash || '').replace(/^#/, '');
    if (!raw) return { stage: -1, proj: '' };
    const [sid, pid] = raw.split('/');
    const i = STAGES.findIndex((s) => s.id === sid);
    return { stage: i, proj: (pid || '').replace(/^p-/, '') };
  }

  function writeHash(i, proj, mode) {
    const id = stageId(i);
    if (!id) return;
    const target = '#' + id + (proj ? '/p-' + proj : '');
    if (window.location.hash === target) return;
    const url = window.location.pathname + window.location.search + target;
    const state = { stage: id, proj: proj || '' };
    if (mode === 'push') window.history.pushState(state, '', url);
    else window.history.replaceState(state, '', url);
  }

  // The deep-linked stage, if the URL names one. The globe is turned to it
  // once the scene exists.
  const initial = readHash();
  const initialStage = initial.stage;
  const initialProj = initial.proj;
  // With no stage in the URL, open on the stage carrying the most of the
  // tree — the most CV bullets plus the most projects. The education rows
  // have neither, so opening on the first stage would show bare ground on
  // the section's first frame, which is the one frame that has to explain
  // what the section is for.
  let opening = initialStage;
  if (opening < 0) {
    let best = -1;
    STAGES.forEach((s, i) => {
      const weight = (s.bullets || []).length + projectsOf(s.id).length;
      if (weight > best) { best = weight; opening = i; }
    });
  }
  if (opening < 0) opening = 0;

  let createGlobeScene = null;
  try {
    // Version the specifier: the module URL is cached aggressively, and a
    // stale globe module silently keeps an old projection after a deploy.
    ({ createGlobeScene } = await import(`./globe-scene.js${Q}`));
  } catch (_) {
    fallbackMode();
    return;
  }
  if (typeof createGlobeScene !== 'function') {
    fallbackMode();
    return;
  }

  /* ---------------------------------------------------- scroll-driven tour
   * On a wide screen with motion allowed, the section pins under the nav and
   * the page's own scroll walks the stages in order, York to the latest
   * role: one stretch of scroll per stage. It is a binding, not a takeover.
   * Turning the globe any other way (buttons, arrow keys, a drag, Back and
   * Forward) scrolls the page to that stage's stretch, so scroll position and
   * stage never disagree. Narrow screens and reduced motion keep the plain
   * section: no pin, and the controls stay the only way to turn. */
  const pinMQ = window.matchMedia('(min-width: 960px) and (min-height: 620px)');
  const PIN_STEP_VH = 42;
  let pinGrid = null;
  let pinOn = false;
  let scrollIdx = -1;
  let lastSource = '';
  let quietUntil = 0;

  function navH() {
    return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 64;
  }
  function pinRange() {
    const r = pinGrid.getBoundingClientRect();
    const start = r.top + window.scrollY - navH();
    const span = Math.max(1, pinGrid.offsetHeight - (window.innerHeight - navH()));
    return { start, span };
  }
  // The stage whose stretch the page is in, or -1 above or below the pin.
  function idxFromScroll() {
    if (!pinOn) return -1;
    const { start, span } = pinRange();
    const p = (window.scrollY - start) / span;
    if (p < 0 || p > 1) return -1;
    return Math.min(STAGES.length - 1, Math.floor(p * STAGES.length));
  }
  function alignScroll(i, force) {
    if (!pinOn || i < 0) return;
    const here = idxFromScroll();
    if (here === i || (here < 0 && !force)) return;
    const { start, span } = pinRange();
    quietUntil = performance.now() + 300;
    scrollIdx = i;
    window.scrollTo({ top: Math.round(start + ((i + 0.5) / STAGES.length) * span), behavior: 'auto' });
  }

  let userTook = false;
  function take() {
    userTook = true;
    if (scene) scene.setAuto(false);
  }

  /* A programmatic turn is a tween, and a tween sweeps the globe past every
   * stage in between — each one reported as it goes. Those intermediate
   * stages are not places the reader went, so they must not repaint the
   * readout or close the card that was just opened. Only the destination is
   * a real arrival. */
  let pending = -1;

  try {
    scene = createGlobeScene(stage, {
      reducedMotion: reduced,
      stages: STAGES.map((s) => ({ ...s, projects: projectsOf(s.id) })),
      onStage: (i) => {
        if (pending >= 0) {
          // Mid-turn: ignore every stage the globe sweeps through and wait
          // for the one the reader actually asked for.
          if (i !== pending) return;
          pending = -1;
        }
        lastIndex = i;
        // The node a card was anchored to belongs to the old stage; it is
        // gone. Close rather than leave a card floating over another tree.
        if (selected !== null && i !== current) closeProject({ silent: true });
        paint(i);
      },
      // A drag on the globe is the reader taking hold: stop the tour.
      onInteract: () => { lastSource = 'drag'; take(); },
      // A tap on a tip node: the node itself becomes the project.
      onProject: (i, k) => {
        if (i < 0) return;
        if (i !== current) paint(i);
        openProject(k, { focus: false });
      },
      // Hovering a node lights its row, exactly as hovering the row lights
      // the node. One highlight, whichever side the pointer is on.
      onProjectHover: (k) => {
        if (selected !== null) return;   // an open card owns the highlight
        currentProject = k;
        markLit(k);
      },
      onSettled: (i) => {
        // The tween has arrived. Whatever index it passes from here on is a
        // real arrival, not something it swept past.
        pending = -1;
        // A turn the page's scroll did not ask for moves the scroll to match.
        if (i >= 0 && lastSource && lastSource !== 'scroll') {
          alignScroll(i, lastSource === 'hash');
          lastSource = '';
        }
        // The globe settled on a stage. If the reader chose it, the URL was
        // already pushed; if the globe advanced on its own, the entry is
        // replaced so the history is not filled with unattended turns.
        if (i >= 0 && !userTook) writeHash(i, '', 'replace');
      },
    });
  } catch (_) {
    scene = null;
  }
  if (!scene) {
    fallbackMode();
    return;
  }

  if (fallback) fallback.hidden = true;
  // Undo the "no globe here" state in case the inline watchdog fired while
  // the module was still loading — a slow start is not a broken one.
  stage.hidden = false;
  const grid = spine.closest('.own-grid');
  if (grid) {
    grid.classList.remove('is-flat');
    // One column from here on: the globe is the CV, and the card beside it
    // carries the words. The printed spine is the fallback, not a second
    // column to read beside the tree.
    grid.classList.add('is-live');
  }
  spine.hidden = true;
  stage.classList.add('is-live');
  // With a live globe the canvas is the control: it can take focus and the
  // arrow keys. Without one the spine is just reading matter.
  stage.tabIndex = 0;

  if (opening >= 0) {
    // Instant: the section's first frame must already show the chosen stage.
    scene.selectStage(STAGES[opening].id, { instant: true });
    lastIndex = opening;
    paint(opening, { scroll: initialStage >= 0 });
    showRow(opening, false);
  }

  /* A URL may name a project as well as a stage: #stage-6/p-14 opens the
   * page with that project already open. The project is the more specific
   * half of the address, so if the stage it names does not hold it — a
   * hand-edited or copied URL — the stage that does hold it wins, and the
   * address bar is rewritten to say where the reader actually is. */
  let openK = -1;
  if (initialProj) {
    const here = projectsOf(stageId(opening)).findIndex((p) => p.i === initialProj);
    if (here >= 0) {
      openK = here;
    } else {
      const owner = STAGES.findIndex((s) => projectsOf(s.id).some((p) => p.i === initialProj));
      if (owner >= 0) {
        opening = owner;
        scene.selectStage(STAGES[owner].id, { instant: true });
        lastIndex = owner;
        paint(owner, { scroll: true });
        showRow(owner, false);
        openK = projectsOf(stageId(owner)).findIndex((p) => p.i === initialProj);
      }
    }
  }
  // The address bar names the stage, and the project when one is open. The
  // opening is a starting point, not a new history entry.
  if (initialStage >= 0 || initialProj) {
    writeHash(opening, openK >= 0 ? initialProj : '', 'replace');
  }
  if (openK >= 0) openProject(openK, { silent: true, focus: false });

  /* The globe is expensive enough to leave off screen: stop rendering it
   * once the section scrolls away, and resume when it comes back. */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => scene.setRunning(entry.isIntersecting));
    }, { rootMargin: '150px 0px' });
    io.observe(stage);
  }

  /* -------------------------------------------------------------- nav UI
   * The globe turns to a stage; the URL follows it. */
  function goTo(i) {
    take();
    lastSource = 'user';
    // A card belongs to the tree it was opened from; turning the globe to
    // another stage takes that tree away.
    closeProject({ silent: true });
    const target = scene.selectStage(STAGES[i].id);
    if (target >= 0) {
      pending = target;
      lastIndex = target;
      paint(target, { scroll: true });
      writeHash(target, '', 'push');
    } else {
      pending = -1;
    }
  }

  function step(dir) {
    take();
    lastSource = 'user';
    closeProject({ silent: true });
    const target = scene.step(dir);
    if (target >= 0) {
      pending = target;
      lastIndex = target;
      paint(target, { scroll: true });
      writeHash(target, '', 'push');
    } else {
      pending = -1;
    }
  }

  // Prev/next beside the globe, so the tour is drivable by pointer as well
  // as by drag and by keyboard.
  const nav = document.createElement('div');
  nav.className = 'gr-nav';
  [['-1', '‹', 'Previous stage'], ['1', '›', 'Next stage']].forEach(([dir, glyph, label]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gr-step';
    b.dataset.dir = dir;
    b.setAttribute('aria-label', label);
    b.textContent = glyph;
    b.addEventListener('click', () => step(Number(dir)));
    nav.appendChild(b);
  });
  const cap = col && col.querySelector('.globe-cap');
  if (cap) cap.appendChild(nav);

  // The card beside the tree drives the tour too, so a pointer reader never
  // has to find the small nav under the canvas.
  if (cvCard) {
    cvCard.querySelectorAll('.cv-step').forEach((b) => {
      b.addEventListener('click', () => step(Number(b.dataset.dir)));
    });
  }

  // "On globe" on a CV row turns the globe to that stage.
  spine.querySelectorAll('.spine-jump').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = STAGES.findIndex((s) => s.id === btn.dataset.stage);
      if (i >= 0) goTo(i);
    });
  });

  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      step(e.key === 'ArrowLeft' ? -1 : 1);
      return;
    }
    // Up and down walk the projects hanging off the selected stage.
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const projects = projectsOf(stageId(scene.getStage()));
      if (!projects.length) return;
      e.preventDefault();
      const dir = e.key === 'ArrowUp' ? -1 : 1;
      const next = (currentProject + dir + projects.length) % projects.length;
      if (selected !== null) {
        // A card is open: walking the projects swaps the card's subject.
        openProject(next, { focus: false });
      } else {
        currentProject = next;
        scene.highlightProject(next);
        markLit(next);
      }
      const li = rows[current] && rows[current].querySelector('.gr-twig[data-proj="' + next + '"]');
      if (li) li.scrollIntoView({ block: 'nearest' });
      return;
    }
    // Enter opens whatever node is lit; Escape closes the open card.
    if (e.key === 'Enter' && currentProject >= 0) {
      e.preventDefault();
      take();
      openProject(currentProject, { focus: true });
      return;
    }
    if (e.key === 'Escape' && selected !== null) {
      e.preventDefault();
      closeProject({ restoreFocus: true });
    }
  });

  // Reading the CV is the reader taking hold too — the highlight should not
  // wander off the row they are looking at.
  spine.addEventListener('focusin', () => scene.setAuto(false));

  /* Back and Forward: the globe turns to the stage the history names, and
   * opens or closes the project it names. */
  function goToHash() {
    const { stage: i, proj } = readHash();
    if (i < 0) return;
    lastSource = 'hash';
    if (scene) scene.selectStage(STAGES[i].id);
    pending = i;
    lastIndex = i;
    paint(i, { scroll: true });
    if (proj) {
      const k = projectsOf(stageId(i)).findIndex((p) => p.i === proj);
      if (k >= 0) openProject(k, { silent: true, focus: false });
      else closeProject({ silent: true });
    } else {
      closeProject({ silent: true });
    }
  }
  window.addEventListener('resize', placeCv);

  pinGrid = grid;
  function onPinScroll() {
    if (!pinOn || performance.now() < quietUntil) return;
    const i = idxFromScroll();
    if (i < 0 || i === scrollIdx) return;
    scrollIdx = i;
    // Scrolling into the section is the reader taking the tour over.
    scene.setAuto(false);
    if (i === current && pending < 0) return;
    lastSource = 'scroll';
    closeProject({ silent: true });
    const target = scene.selectStage(STAGES[i].id);
    if (target >= 0) {
      pending = target;
      lastIndex = target;
      paint(target);
      // Scrolling is reading, not navigating: replace, never push.
      writeHash(target, '', 'replace');
    }
  }
  let pinTick = false;
  function queuePinScroll() {
    if (pinTick) return;
    pinTick = true;
    requestAnimationFrame(() => { pinTick = false; onPinScroll(); });
  }
  function setPin() {
    const want = !!grid && !reduced && pinMQ.matches;
    if (want === pinOn) return;
    pinOn = want;
    grid.classList.toggle('is-pinned', want);
    grid.style.setProperty('--stages', String(STAGES.length));
    grid.style.setProperty('--pin-step', PIN_STEP_VH + 'vh');
    scrollIdx = -1;
    placeCv();
  }
  setPin();
  if (pinMQ.addEventListener) pinMQ.addEventListener('change', setPin);
  window.addEventListener('scroll', queuePinScroll, { passive: true });
  // A deep link lands on its stage's stretch of the tour, not at the top of it.
  if (pinOn && initialStage >= 0) {
    requestAnimationFrame(() => alignScroll(opening, true));
  }

  window.addEventListener('popstate', goToHash);
  // A hash typed or edited by hand does not fire popstate, only hashchange.
  window.addEventListener('hashchange', goToHash);

  // The opening stage is authoritative until the globe reports otherwise.
  // Do not reconcile against scene.getStage() here: selectStage() only
  // starts a tween, and if the globe is below the fold no frame has run, so
  // getStage() still holds the pre-tween index and would paint that over the
  // stage we just chose. The onStage callback corrects the highlight as soon
  // as the first real frame lands.
}
