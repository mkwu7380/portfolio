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

import { PROJECTS } from './data/projects.js';
import { STAGES, nodesForStage } from './data/branch-tree.js';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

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

  paint(0);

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

  function readHash() {
    const id = (window.location.hash || '').replace(/^#/, '');
    if (!id) return -1;
    return STAGES.findIndex((s) => s.id === id);
  }

  function writeHash(i, mode) {
    const id = stageId(i);
    if (!id) return;
    const target = '#' + id;
    if (window.location.hash === target) return;
    const url = window.location.pathname + window.location.search + target;
    if (mode === 'push') window.history.pushState({ stage: id }, '', url);
    else window.history.replaceState({ stage: id }, '', url);
  }

  // The deep-linked stage, if the URL names one. The globe is turned to it
  // once the scene exists.
  const initial = readHash();
  // With no stage in the URL, open on the stage carrying the most of the
  // tree — the most CV bullets plus the most projects. The education rows
  // have neither, so opening on the first stage would show bare ground on
  // the section's first frame, which is the one frame that has to explain
  // what the section is for.
  let opening = initial;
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
    ({ createGlobeScene } = await import('./globe-scene.js?v=12'));
  } catch (_) {
    fallbackMode();
    return;
  }
  if (typeof createGlobeScene !== 'function') {
    fallbackMode();
    return;
  }

  let userTook = false;
  function take() {
    userTook = true;
    if (scene) scene.setAuto(false);
  }

  try {
    scene = createGlobeScene(stage, {
      reducedMotion: reduced,
      stages: STAGES.map((s) => ({ ...s, projects: projectsOf(s.id) })),
      onStage: (i) => { lastIndex = i; paint(i); },
      // A drag on the globe is the reader taking hold: stop the tour.
      onInteract: () => take(),
      onSettled: (i) => {
        // The globe settled on a stage. If the reader chose it, the URL was
        // already pushed; if the globe advanced on its own, the entry is
        // replaced so the history is not filled with unattended turns.
        if (i >= 0 && !userTook) writeHash(i, 'replace');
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
  if (grid) grid.classList.remove('is-flat');
  stage.classList.add('is-live');
  // With a live globe the canvas is the control: it can take focus and the
  // arrow keys. Without one the spine is just reading matter.
  stage.tabIndex = 0;

  if (opening >= 0) {
    // Instant: the section's first frame must already show the chosen stage.
    scene.selectStage(STAGES[opening].id, { instant: true });
    lastIndex = opening;
    paint(opening, { scroll: initial >= 0 });
    // The opening stage is the starting point, not a new history entry.
    if (initial >= 0) writeHash(opening, 'replace');
    showRow(opening, false);
  }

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
    const target = scene.selectStage(STAGES[i].id);
    if (target >= 0) {
      lastIndex = target;
      paint(target, { scroll: true });
      writeHash(target, 'push');
    }
  }

  function step(dir) {
    take();
    const target = scene.step(dir);
    if (target >= 0) {
      lastIndex = target;
      paint(target, { scroll: true });
      writeHash(target, 'push');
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
      currentProject = next;
      scene.highlightProject(next);
      markLit(next);
      const li = rows[current] && rows[current].querySelector('.gr-twig[data-proj="' + next + '"]');
      if (li) li.scrollIntoView({ block: 'nearest' });
    }
  });

  // Hovering a project row lights up that branch in the 3D tree, and marks
  // the row the same way the arrow keys do, so the two agree on what is lit.
  spine.querySelectorAll('.gr-twig').forEach((li) => {
    const k = Number(li.dataset.proj);
    const row = li.closest('.spine-stage');
    li.addEventListener('mouseenter', () => {
      if (!row || !row.classList.contains('is-current')) return;
      currentProject = k;
      scene.highlightProject(k);
      markLit(k);
    });
    li.addEventListener('mouseleave', () => {
      currentProject = -1;
      scene.highlightProject(-1);
      markLit(-1);
    });
  });

  // Reading the CV is the reader taking hold too — the highlight should not
  // wander off the row they are looking at.
  spine.addEventListener('focusin', () => scene.setAuto(false));

  /* Back and Forward: the globe turns to the stage the history names. */
  function goToHash() {
    const i = readHash();
    if (i < 0) return;
    if (scene) scene.selectStage(STAGES[i].id);
    lastIndex = i;
    paint(i, { scroll: true });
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
