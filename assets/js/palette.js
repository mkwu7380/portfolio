/* Command palette — ⌘K / Ctrl+K
 *
 * Searches every page and every project in one place. The index is built
 * from the same data module the work page uses, so it never drifts from
 * what is actually on the site.
 */

import { PROJECTS, CATEGORIES } from './data/projects.js';

const PAGES = [
  { title: 'Home', url: 'index.html', meta: 'Hero, selected work, focus areas', group: 'Pages' },
  { title: 'Work', url: 'work.html', meta: 'All 19 projects, filterable', group: 'Pages' },
  { title: 'About', url: 'about.html', meta: 'Experience, stack, agent system, education', group: 'Pages' },
  { title: 'Contact', url: 'contact.html', meta: 'Email, phone, CV, what I am looking for', group: 'Pages' },
];

const ACTIONS = [
  { title: 'Download CV', url: 'cv/Michael-Chun-Kin-Wu-CV.pdf', meta: 'PDF · 3 pages', group: 'Actions', external: true },
  { title: 'Send an email', url: 'mailto:wuchunkin123@gmail.com', meta: 'wuchunkin123@gmail.com', group: 'Actions', external: true },
  { title: 'GitHub profile', url: 'https://github.com/mkwu7380', meta: 'github.com/mkwu7380', group: 'Actions', external: true },
  { title: 'LinkedIn profile', url: 'https://linkedin.com/in/michael-chun-kin-wu-67952b141', meta: 'Michael Chun Kin Wu', group: 'Actions', external: true },
];

function buildIndex() {
  const items = [];
  for (const p of PAGES) items.push({ ...p, kind: 'page', hay: `${p.title} ${p.meta}`.toLowerCase() });
  for (const a of ACTIONS) items.push({ ...a, kind: 'action', hay: `${a.title} ${a.meta}`.toLowerCase() });
  for (const pr of PROJECTS) {
    const cat = pr.c.map((c) => (CATEGORIES.find((x) => x.key === c) || {}).label || c).join(' · ');
    items.push({
      title: pr.t,
      url: `work.html#p-${pr.i}`,
      meta: `${pr.tag} — ${cat}`,
      group: 'Projects',
      kind: 'project',
      index: pr.i,
      hay: `${pr.t} ${pr.tag} ${pr.l} ${pr.g.join(' ')} ${cat}`.toLowerCase(),
    });
  }
  return items;
}

/* Subsequence match with a bonus for contiguous and word-boundary hits, so
   "swui" finds "SwiftUI" and "step" finds "StepFlow". */
function score(item, q) {
  if (!q) return item.kind === 'page' ? 100 : item.kind === 'action' ? 90 : 10;
  const hay = item.hay;
  let hi = 0;
  let s = 0;
  let streak = 0;
  for (let i = 0; i < q.length; i++) {
    const c = q[i];
    if (c === ' ') continue;
    const at = hay.indexOf(c, hi);
    if (at === -1) return -1;
    if (at === hi && hi > 0) { streak++; s += 12 + streak * 4; }
    else { streak = 0; s += 6; }
    if (at === 0 || hay[at - 1] === ' ' || hay[at - 1] === '-' || hay[at - 1] === '/') s += 14;
    hi = at + 1;
  }
  // Prefer shorter haystacks so a title beats a long description.
  return s - Math.floor(hay.length / 40);
}

export function initPalette({ page } = {}) {
  const index = buildIndex();
  let open = false;
  let items = [];
  let active = 0;
  let lastFocus = null;

  const overlay = document.createElement('div');
  overlay.className = 'palette-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="palette-panel" role="dialog" aria-modal="true" aria-label="Search projects and pages">
      <div class="palette-field">
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="7" cy="7" r="4.6"/><path d="M10.6 10.6 14 14"/></svg>
        <input type="text" class="palette-input" id="paletteInput" placeholder="Search projects, stack, pages…"
               role="combobox" aria-expanded="true" aria-controls="paletteResults" aria-autocomplete="list" autocomplete="off" spellcheck="false">
        <kbd class="palette-esc">Esc</kbd>
      </div>
      <div class="palette-results" id="paletteResults" role="listbox" aria-label="Results"></div>
      <div class="palette-foot">
        <span><kbd>↑</kbd><kbd>↓</kbd> to move</span>
        <span><kbd>↵</kbd> to open</span>
        <span><kbd>esc</kbd> to close</span>
      </div>
    </div>`;
  document.body.appendChild(overlay);

  const input = overlay.querySelector('#paletteInput');
  const results = overlay.querySelector('#paletteResults');

  function render(q) {
    const query = q.trim().toLowerCase();
    const scored = index
      .map((it) => ({ it, s: score(it, query) }))
      .filter((x) => x.s >= 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 40)
      .map((x) => x.it);

    items = scored;
    active = 0;

    if (!scored.length) {
      results.innerHTML = `<p class="palette-empty">Nothing matches “${q.replace(/[<>&]/g, '')}”.</p>`;
      return;
    }

    let html = '';
    let group = null;
    scored.forEach((it, i) => {
      if (it.group !== group) {
        group = it.group;
        html += `<p class="palette-group">${group}</p>`;
      }
      html += `<a class="palette-item${i === 0 ? ' is-active' : ''}" role="option" aria-selected="${i === 0}" data-i="${i}" href="${it.url}">
        <span class="palette-item-title">${it.title}</span>
        <span class="palette-item-meta">${it.meta}</span>
      </a>`;
    });
    results.innerHTML = html;
    results.scrollTop = 0;
  }

  function setActive(i) {
    const nodes = results.querySelectorAll('.palette-item');
    if (!nodes.length) return;
    active = Math.max(0, Math.min(i, nodes.length - 1));
    nodes.forEach((n, k) => {
      const on = k === active;
      n.classList.toggle('is-active', on);
      n.setAttribute('aria-selected', String(on));
      if (on) n.scrollIntoView({ block: 'nearest' });
    });
  }

  function show() {
    if (open) return;
    open = true;
    lastFocus = document.activeElement;
    overlay.hidden = false;
    document.documentElement.classList.add('palette-open');
    input.value = '';
    render('');
    input.focus();
  }

  function hide() {
    if (!open) return;
    open = false;
    overlay.hidden = true;
    document.documentElement.classList.remove('palette-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* Palette entries are real links, but they live inside the overlay, so
   * the browser never navigates them on its own. Instead of assigning
   * location.href, a real click is dispatched on a temporary anchor so
   * the page-transition module sees it and can play the sheet on the way
   * out. With reduced motion, or no WebGL, the click simply navigates. */
  function go(url) {
    hide();
    var a = document.createElement('a');
    a.href = url;
    a.style.position = 'absolute';
    a.style.width = '1px';
    a.style.height = '1px';
    a.style.overflow = 'hidden';
    a.style.clip = 'rect(0 0 0 0)';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) hide();
  });

  input.addEventListener('input', () => render(input.value));

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const node = results.querySelectorAll('.palette-item')[active];
      if (node) go(node.getAttribute('href'));
    } else if (e.key === 'Escape') { e.preventDefault(); hide(); }
  });

  results.addEventListener('click', (e) => {
    const node = e.target.closest('.palette-item');
    if (!node) return;
    e.preventDefault();
    go(node.getAttribute('href'));
  });

  results.addEventListener('mousemove', (e) => {
    const node = e.target.closest('.palette-item');
    if (node) setActive(Number(node.dataset.i));
  });

  document.addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      open ? hide() : show();
      return;
    }

    // "/" opens the palette when the visitor is not typing.
    if (e.key === '/' && !typing && !open) {
      e.preventDefault();
      show();
      return;
    }

    if (e.key === 'Escape' && open) { e.preventDefault(); hide(); }
  });

  const button = document.getElementById('navSearch');
  if (button) {
    button.addEventListener('click', () => { open ? hide() : show(); });
  }

  // Nothing on this page needs the palette? It still works — it is a
  // site-wide index, not a per-page widget.
  return { show, hide };
}
