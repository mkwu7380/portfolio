/* Portfolio — the CV tree
 *
 * The globe is the index for the whole career. Ten stage anchors ring the
 * sphere; the one facing the camera is the selected stage, and its tree
 * grows out of the planet — the trunk is the role, a leaf cluster per CV
 * bullet, and a twig per project, each twig ending in a tip node.
 *
 * The panel below the globe reads out the selected stage: what the role
 * was, what the CV says was done in it, and which projects hang off it.
 * That is the same tree the 3D shows, in words.
 *
 * The anchors are a selector, not a map — every project here was built in
 * Hong Kong, so pinning them to coordinates would either stack ten pins on
 * one city or invent offices that never existed.
 *
 * WebGL is optional. Without it the panel becomes a plain index of all ten
 * stages and all nineteen projects, so the section never depends on the
 * canvas to be useful.
 */

import { PROJECTS } from './data/projects.js';
import { STAGES, nodesForStage } from './data/branch-tree.js';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const KIND_LABEL = {
  education: 'Education',
  role: 'Role',
  personal: 'Personal project',
  ownwork: 'Own work',
};

/** The projects under a stage, in the order the tree draws its twigs. */
const projectsOf = (stageId) =>
  nodesForStage(stageId).map((n) => {
    const p = PROJECTS.find((x) => x.i === n.i);
    return p ? { ...p, node: n } : null;
  }).filter(Boolean);

export async function initOwnProjects() {
  const stage = document.getElementById('globeStage');
  if (!stage) return;

  const fallback = document.getElementById('globeFallback');
  const col = stage.parentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scene = null;

  /* ------------------------------------------------------------ readout */
  const readout = document.createElement('div');
  readout.className = 'globe-readout';
  readout.setAttribute('role', 'group');
  readout.setAttribute('aria-label', 'Career stage selected on the globe');

  const cap = col && col.querySelector('.globe-cap');
  if (cap && cap.parentNode) cap.parentNode.insertBefore(readout, cap.nextSibling);
  else if (col) col.appendChild(readout);

  const elMeta = document.createElement('p');
  elMeta.className = 'gr-meta';
  const elIndex = document.createElement('span');
  elIndex.className = 'gr-index';
  const elOf = document.createElement('span');
  elOf.className = 'gr-of';
  const elTag = document.createElement('span');
  elTag.className = 'gr-tag';
  elMeta.append(elIndex, elOf, elTag);

  const elTitle = document.createElement('h3');
  elTitle.className = 'gr-title';
  const elPeriod = document.createElement('p');
  elPeriod.className = 'gr-period';

  const elBullets = document.createElement('ul');
  elBullets.className = 'gr-bullets';

  const elSkills = document.createElement('div');
  elSkills.className = 'tags gr-skills';

  const elProjects = document.createElement('div');
  elProjects.className = 'gr-projects';

  const elFoot = document.createElement('div');
  elFoot.className = 'gr-foot';
  const elOpen = document.createElement('a');
  elOpen.className = 'gr-open';
  elOpen.href = 'work.html';
  const elNav = document.createElement('div');
  elNav.className = 'gr-nav';
  const btnPrev = document.createElement('button');
  btnPrev.type = 'button';
  btnPrev.className = 'gr-step';
  btnPrev.dataset.dir = '-1';
  btnPrev.setAttribute('aria-label', 'Previous stage');
  btnPrev.textContent = '‹';
  const btnNext = document.createElement('button');
  btnNext.type = 'button';
  btnNext.className = 'gr-step';
  btnNext.dataset.dir = '1';
  btnNext.setAttribute('aria-label', 'Next stage');
  btnNext.textContent = '›';
  elNav.append(btnPrev, btnNext);
  elFoot.append(elOpen, elNav);

  readout.append(elMeta, elTitle, elPeriod, elBullets, elSkills, elProjects, elFoot);

  /* The readout is part of the turn, not a caption that snaps afterwards:
   * text fades out as the globe leaves a stage, stays gone while it
   * travels, and comes back as it lands. Dragging is the exception — the
   * visitor is moving the globe themselves, so the text follows live. */
  let current = -1;
  let lastIndex = 0;
  let swapping = false;
  let currentProject = -1;

  function paint(i) {
    const s = STAGES[i];
    if (!s) return;
    current = i;
    const projects = projectsOf(s.id);

    elIndex.textContent = String(i + 1).padStart(2, '0');
    elOf.textContent = '/ ' + STAGES.length + ' stages';
    elTag.textContent = KIND_LABEL[s.kind] || s.kind;
    elTitle.textContent = s.role;
    elPeriod.textContent = s.period || '';

    elBullets.innerHTML = (s.bullets || [])
      .map((b) => '<li>' + esc(b) + '</li>')
      .join('');
    elBullets.hidden = !(s.bullets || []).length;

    elSkills.innerHTML = (s.skills || [])
      .map((k) => '<span>' + esc(k) + '</span>')
      .join('');
    elSkills.hidden = !(s.skills || []).length;

    if (projects.length) {
      elProjects.innerHTML =
        '<h4 class="gr-subhead">Projects from this stage</h4>' +
        '<ul class="gr-tree">' +
        projects.map((p, k) =>
          '<li class="gr-twig" data-proj="' + k + '">' +
          '<a href="work.html#p-' + esc(p.i) + '">' +
          '<span class="gr-twig-num">' + esc(p.i) + '</span>' +
          '<span class="gr-twig-title">' + esc(p.t) + '</span>' +
          '</a>' +
          '<span class="gr-twig-tag">' + esc(p.tag) + '</span>' +
          '</li>'
        ).join('') +
        '</ul>';
      elProjects.hidden = false;
      elOpen.textContent = 'All projects ';
      elOpen.appendChild(Object.assign(document.createElement('span'), {
        className: 'arr', textContent: '→',
      }));
      elOpen.setAttribute('aria-label', 'Open the full project index');
    } else {
      elProjects.innerHTML =
        '<p class="gr-none">No project in the catalogue is attributed to this ' +
        'stage. The work described above is the record of it.</p>';
      elProjects.hidden = false;
      elOpen.textContent = 'All projects ';
      elOpen.appendChild(Object.assign(document.createElement('span'), {
        className: 'arr', textContent: '→',
      }));
      elOpen.setAttribute('aria-label', 'Open the full project index');
    }

    // Hovering a twig lights up that branch in the 3D tree, and marks the
    // row the same way the arrow keys do, so the two agree on what is lit.
    elProjects.querySelectorAll('.gr-twig').forEach((li) => {
      const k = Number(li.dataset.proj);
      li.addEventListener('mouseenter', () => {
        currentProject = k;
        if (scene) scene.highlightProject(k);
        markLit(k);
      });
      li.addEventListener('mouseleave', () => {
        currentProject = -1;
        if (scene) scene.highlightProject(-1);
        markLit(-1);
      });
    });
  }

  /** Mark the project row the reader has selected, if any. */
  function markLit(k) {
    readout.querySelectorAll('.gr-twig.is-lit').forEach((n) => n.classList.remove('is-lit'));
    if (k < 0) return;
    const li = readout.querySelector('.gr-twig[data-proj="' + k + '"]');
    if (li) li.classList.add('is-lit');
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
   * becomes a plain index so every stage and every project is still one
   * click away. */
  function fallbackMode() {
    stage.hidden = true;
    if (fallback) fallback.hidden = false;
    const hint = col && col.querySelector('.globe-hint');
    if (hint) hint.hidden = true;

    const stageList = STAGES.map((s, i) => {
      const projects = projectsOf(s.id);
      const links = projects.length
        ? '<ul class="gr-list">' + projects.map((p) =>
            '<li><a href="work.html#p-' + esc(p.i) + '">' + esc(p.t) + '</a></li>').join('') + '</ul>'
        : '';
      return (
        '<li class="gr-static-stage">' +
        '<div class="gr-static-head"><span class="gr-index">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<span class="gr-tag">' + esc(KIND_LABEL[s.kind] || s.kind) + '</span></div>' +
        '<h3 class="gr-title">' + esc(s.role) + '</h3>' +
        '<p class="gr-period">' + esc(s.period || '') + '</p>' +
        ((s.bullets || []).length
          ? '<ul class="gr-bullets">' + s.bullets.map((b) => '<li>' + esc(b) + '</li>').join('') + '</ul>'
          : '') +
        links +
        '</li>'
      );
    }).join('');

    readout.classList.add('is-static');
    readout.innerHTML =
      '<p class="gr-static-note">All ' + STAGES.length + ' stages of the CV and all ' +
      PROJECTS.length + ' projects. The interactive globe needs WebGL — this index does not.</p>' +
      '<ol class="gr-stages">' + stageList + '</ol>';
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

  let createGlobeScene = null;
  try {
    // Version the specifier: the module URL is cached aggressively, and a
    // stale globe module silently keeps an old projection after a deploy.
    ({ createGlobeScene } = await import('./globe-scene.js?v=6'));
  } catch (_) {
    fallbackMode();
    return;
  }
  if (typeof createGlobeScene !== 'function') {
    fallbackMode();
    return;
  }

  try {
    scene = createGlobeScene(stage, {
      reducedMotion: reduced,
      stages: STAGES.map((s) => ({ ...s, projects: projectsOf(s.id) })),
      onStage: (i) => { lastIndex = i; if (!swapping) paint(i); },
      onTurn: () => beginSwap(),
      // A drag on the globe is the reader taking hold: stop the tour.
      onInteract: () => take(),
      onSettled: (i) => {
        settle();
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
  stage.classList.add('is-live');

  if (initial >= 0) {
    scene.selectStage(STAGES[initial].id);
    lastIndex = initial;
    paint(initial);
    // The deep-linked stage is the starting point, not a new history entry.
    writeHash(initial, 'replace');
  }

  /* The globe is expensive enough to leave off screen: stop rendering it
   * once the section scrolls away, and resume when it comes back. */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => scene.setRunning(entry.isIntersecting));
    }, { rootMargin: '150px 0px' });
    io.observe(stage);
  }

  /* The globe turns to a stage; the URL follows it. */
  let userTook = false;
  function take() {
    userTook = true;
    scene.setAuto(false);
  }

  readout.querySelectorAll('.gr-step').forEach((btn) => {
    btn.addEventListener('click', () => {
      take();
      const target = scene.step(Number(btn.dataset.dir) || 1);
      writeHash(target, 'push');
    });
  });

  readout.addEventListener('focusin', () => scene.setAuto(false));
  readout.addEventListener('focusout', () => { if (!userTook) scene.setAuto(true); });

  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      take();
      const target = scene.step(e.key === 'ArrowLeft' ? -1 : 1);
      writeHash(target, 'push');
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
      const li = readout.querySelector('.gr-twig[data-proj="' + next + '"]');
      if (li) li.scrollIntoView({ block: 'nearest' });
    }
  });

  /* Back and Forward: the globe turns to the stage the history names. */
  function goToHash() {
    const i = readHash();
    if (i < 0) return;
    if (scene) scene.selectStage(STAGES[i].id);
    lastIndex = i;
    paint(i);
  }
  window.addEventListener('popstate', goToHash);
  // A hash typed or edited by hand does not fire popstate, only hashchange.
  window.addEventListener('hashchange', goToHash);

  // The first frame reports its own active stage; make sure the readout is
  // never left on stage 01 if the scene opens somewhere else.
  if (scene.getStage() > 0) paint(scene.getStage());
}
