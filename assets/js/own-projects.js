/* Portfolio — own projects
 *
 * The globe is a dial over the whole project set: turning it selects a
 * project and the readout underneath says what that project did. The ring
 * of nodes is a selector, not a map — every project here was built in Hong
 * Kong, so pinning them to coordinates would either stack nineteen pins on
 * one city or invent offices that never existed.
 *
 * WebGL is optional. Without it the readout still lists every project as a
 * plain link, so the section never depends on the canvas to be useful.
 */

import { PROJECTS } from './data/projects.js';

const TOTAL = PROJECTS.length;

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function initOwnProjects() {
  const stage = document.getElementById('globeStage');
  if (!stage) return;

  const fallback = document.getElementById('globeFallback');
  const col = stage.parentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------ readout */
  const readout = document.createElement('div');
  readout.className = 'globe-readout';
  readout.setAttribute('role', 'group');
  readout.setAttribute('aria-label', 'Project selected on the globe');
  readout.innerHTML =
    '<p class="gr-meta"><span class="gr-index"></span><span class="gr-of">/ ' + TOTAL + '</span>' +
    '<span class="gr-tag"></span></p>' +
    '<h3 class="gr-title"></h3>' +
    '<p class="gr-lede"></p>' +
    '<div class="gr-foot">' +
    '<a class="gr-open" href="work.html">Open project <span class="arr">\u2192</span></a>' +
    '<div class="gr-nav">' +
    '<button type="button" class="gr-step" data-dir="-1" aria-label="Previous project">\u2039</button>' +
    '<button type="button" class="gr-step" data-dir="1" aria-label="Next project">\u203a</button>' +
    '</div></div>';

  const cap = col && col.querySelector('.globe-cap');
  if (cap && cap.parentNode) cap.parentNode.insertBefore(readout, cap.nextSibling);
  else if (col) col.appendChild(readout);

  const elIndex = readout.querySelector('.gr-index');
  const elTag = readout.querySelector('.gr-tag');
  const elTitle = readout.querySelector('.gr-title');
  const elLede = readout.querySelector('.gr-lede');
  const elOpen = readout.querySelector('.gr-open');

  /* The readout is part of the turn, not a caption that snaps afterwards:
   * text fades out as the globe leaves a node, stays gone while it travels,
   * and comes back as it lands. Dragging is the exception — the visitor is
   * moving the globe themselves, so the text follows live. */
  let current = -1;
  let lastIndex = 0;
  let swapping = false;

  function paint(i) {
    const p = PROJECTS[i];
    if (!p) return;
    current = i;
    elIndex.textContent = p.i;
    elTag.textContent = p.tag;
    elTitle.textContent = p.t;
    elLede.textContent = p.l;
    elOpen.href = 'work.html#p-' + p.i;
    elOpen.setAttribute('aria-label', 'Open project: ' + p.t);
  }

  function beginSwap() {
    if (reduced || swapping) return;
    swapping = true;
    readout.classList.add('is-swapping');
  }

  function settle() {
    if (!swapping) return;
    paint(lastIndex);
    readout.classList.remove('is-swapping');
    swapping = false;
  }

  paint(0);

  /* --------------------------------------------------------- no-WebGL UI
   * The dial needs a canvas; a list does not. With no scene the readout
   * becomes a plain index so every project is still one click away. */
  function fallbackMode() {
    stage.hidden = true;
    if (fallback) fallback.hidden = false;
    const hint = col && col.querySelector('.globe-hint');
    if (hint) hint.hidden = true;

    const links = PROJECTS.map(
      (p) => '<li><a href="work.html#p-' + p.i + '">' + esc(p.t) + '</a></li>'
    ).join('');
    // No meta row here: the caption above the panel already says "19 projects",
    // so repeating it would just be a second heading for the same list.
    readout.classList.add('is-static');
    readout.innerHTML = '<ul class="gr-list">' + links + '</ul>';
  }

  let createGlobeScene = null;
  try {
    // Version the specifier: the module URL is cached aggressively, and a
    // stale globe module silently keeps an old projection after a deploy.
    ({ createGlobeScene } = await import('./globe-scene.js?v=5'));
  } catch (_) {
    fallbackMode();
    return;
  }
  if (typeof createGlobeScene !== 'function') {
    fallbackMode();
    return;
  }

  let scene = null;
  try {
    scene = createGlobeScene(stage, {
      reducedMotion: reduced,
      nodes: PROJECTS.map((p) => ({ id: p.i, title: p.t })),
      onActive: (i) => { lastIndex = i; if (!swapping) paint(i); },
      onTurn: () => beginSwap(),
      onSettled: () => settle(),
    });
  } catch (_) {
    scene = null;
  }
  if (!scene) {
    fallbackMode();
    return;
  }

  if (fallback) fallback.hidden = true;
  stage.classList.add('is-live');

  /* The globe is expensive enough to leave off screen: stop rendering it
   * once the section scrolls away, and resume when it comes back. */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => scene.setRunning(entry.isIntersecting));
    }, { rootMargin: '150px 0px' });
    io.observe(stage);
  }

  /* Stepping: buttons and arrow keys. Once the visitor takes the dial they
   * keep it — a cursor resting over the panel must not silently freeze the
   * auto-advance, which is what a hover pause did. */
  let userTook = false;
  function take() {
    userTook = true;
    scene.setAuto(false);
  }

  readout.querySelectorAll('.gr-step').forEach((btn) => {
    btn.addEventListener('click', () => {
      take();
      scene.step(Number(btn.dataset.dir) || 1);
    });
  });

  readout.addEventListener('focusin', () => scene.setAuto(false));
  readout.addEventListener('focusout', () => { if (!userTook) scene.setAuto(true); });

  stage.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    take();
    scene.step(e.key === 'ArrowLeft' ? -1 : 1);
  });

  // The first frame reports its own active node; make sure the readout is
  // never left on project 01 if the scene opens somewhere else.
  if (scene.getActive() > 0) paint(scene.getActive());
}
