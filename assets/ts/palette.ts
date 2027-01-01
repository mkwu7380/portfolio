/* Command palette — ⌘K / Ctrl+K
 *
 * Searches every page and every project in one place. The index is built
 * from the same data module the work page uses, so it never drifts from
 * what is actually on the site.
 */

import { PROJECTS, CATEGORIES } from './data/projects.js';
import { closest, need } from './dom.js';
import { makeSheet } from './components/sheet.js';

type Kind = 'page' | 'action' | 'job' | 'project';
interface Entry { title: string; url: string; meta: string; group: string; kind: Kind; hay: string }

const PAGES = [
  { title: 'Home', url: 'index.html', meta: 'The walk, my jobs, my apps', group: 'Pages' },
  { title: 'Work', url: 'work.html', meta: 'Jobs, apps and projects you can try', group: 'Pages' },
  { title: 'About', url: 'about.html', meta: 'Experience, stack, education', group: 'Pages' },
  { title: 'Contact', url: 'contact.html', meta: 'Email, phone, CV, what I am looking for', group: 'Pages' },
];

const JOBS = [
  { title: 'Octopus', url: 'work.html#octopus', meta: 'Swift, React, iAM Smart sign-in' },
  { title: 'Hang Seng Bank', url: 'work.html#hang-seng', meta: 'SwiftUI, MVVM, unit tests' },
  { title: 'GreenTomato', url: 'work.html#greentomato', meta: 'UIKit, REST APIs, caching' },
];

const ACTIONS = [
  { title: 'Download CV', url: 'cv/Michael-Chun-Kin-Wu-CV.pdf', meta: 'PDF · 3 pages', group: 'Actions' },
  { title: 'Send an email', url: 'mailto:wuchunkin123@gmail.com', meta: 'wuchunkin123@gmail.com', group: 'Actions' },
  { title: 'GitHub profile', url: 'https://github.com/mkwu7380', meta: 'github.com/mkwu7380', group: 'Actions' },
  { title: 'LinkedIn profile', url: 'https://linkedin.com/in/michael-chun-kin-wu-67952b141', meta: 'Michael Chun Kin Wu', group: 'Actions' },
];

function buildIndex() {
  const items: Entry[] = [];
  for (const p of PAGES) items.push({ ...p, kind: 'page', hay: `${p.title} ${p.meta}`.toLowerCase() });
  for (const a of ACTIONS) items.push({ ...a, kind: 'action', hay: `${a.title} ${a.meta}`.toLowerCase() });
  for (const j of JOBS) items.push({ ...j, group: 'Jobs', kind: 'job', hay: `${j.title} ${j.meta}`.toLowerCase() });
  for (const pr of PROJECTS) {
    const cat = pr.c.map((c) => CATEGORIES.find((x) => x.key === c)?.label ?? c).join(' · ');
    items.push({
      title: pr.t,
      url: `work.html#p-${pr.i}`,
      meta: `${pr.tag} — ${cat}`,
      group: 'Projects',
      kind: 'project',
      hay: `${pr.t} ${pr.tag} ${pr.l} ${pr.g.join(' ')} ${cat}`.toLowerCase(),
    });
  }
  return items;
}

/* Every typed word must start a word of the entry, or sit inside its title, so
   "flow" finds StepFlow and a word the site does not have finds nothing. */
function score(item: Entry, q: string) {
  if (!q) return item.kind === 'page' ? 100 : item.kind === 'action' ? 90 : item.kind === 'job' ? 50 : 10;
  const title = item.title.toLowerCase();
  let s = 0;
  for (const w of q.split(/\s+/)) {
    const starts = (t: string) => t.split(/[^\p{L}\p{N}+#]+/u).some((x) => x.startsWith(w)) || (/[^\p{L}\p{N}]/u.test(w) && t.includes(w));
    if (title.startsWith(w)) s += 100;
    else if (starts(title)) s += 80;
    else if (title.includes(w)) s += 60;
    else if (starts(item.hay)) s += 20;
    else return -1;
  }
  return s;
}

export function initPalette() {
  const index = buildIndex();
  let open = false;
  let items: Entry[] = [];
  let active = 0;
  let lastFocus: Element | null = null;

  const overlay = document.createElement('div');
  overlay.className = 'palette-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="palette-panel" role="dialog" aria-modal="true" aria-label="Search projects and pages">
      <div class="palette-field">
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="7" cy="7" r="4.6"/><path d="M10.6 10.6 14 14"/></svg>
        <input type="text" class="palette-input" id="paletteInput" placeholder="Search the site"
               role="combobox" aria-expanded="true" aria-controls="paletteResults" aria-autocomplete="list" autocomplete="off" spellcheck="false">
        <button type="button" class="palette-esc" tabindex="-1">Close</button>
      </div>
      <div class="palette-results" id="paletteResults" role="listbox" aria-label="Results"></div>
      <div class="palette-foot">
        <span><kbd>↑</kbd><kbd>↓</kbd> to move</span>
        <span><kbd>↵</kbd> to open</span>
        <span><kbd>esc</kbd> to close</span>
      </div>
    </div>`;
  document.body.appendChild(overlay);

  const input = need<HTMLInputElement>(overlay, '#paletteInput');
  const results = need(overlay, '#paletteResults');

  const sheet = makeSheet(overlay, need(overlay, '.palette-panel'), hide);

  function render(q: string) {
    const query = q.trim().toLowerCase();
    const scored = index
      .map((it) => ({ it, s: score(it, query) }))
      .filter((x) => x.s >= 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 40)
      .map((x) => x.it);
    const order = [...new Set(scored.map((it) => it.group))];
    scored.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));

    items = scored;
    active = 0;

    if (!scored.length) {
      results.innerHTML = `<p class="palette-empty">Nothing matches “${q.replace(/[<>&]/g, '')}”.</p>`;
      return;
    }

    let html = '';
    let group = '';
    scored.forEach((it, i) => {
      if (it.group !== group) {
        group = it.group;
        html += `<p class="palette-group">${group}</p>`;
      }
      html += `<a class="palette-item${i === 0 ? ' is-active' : ''}" role="option" tabindex="-1" aria-selected="${i === 0}" data-i="${i}" href="${it.url}">
        <span class="palette-item-title">${it.title}</span>
        <span class="palette-item-meta">${it.meta}</span>
      </a>`;
    });
    results.innerHTML = html;
    results.scrollTop = 0;
  }

  function setActive(i: number) {
    const nodes = results.querySelectorAll<HTMLElement>('.palette-item');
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
    sheet.open();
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
    if (lastFocus instanceof HTMLElement) lastFocus.focus();
  }

  /* Palette entries are real links, but they live inside the overlay, so
   * the browser never navigates them on its own. Instead of assigning
   * location.href, a real click is dispatched on a temporary anchor so
   * the page-transition module sees it and can play the sheet on the way
   * out. With reduced motion, or no WebGL, the click simply navigates. */
  function go(node: HTMLElement, newTab: boolean) {
    const it = items[Number(node.dataset.i)];
    hide();
    const a = document.createElement('a');
    a.href = it.url;
    if (it.url.endsWith('.pdf')) a.download = '';
    else if (newTab || /^https?:/.test(it.url)) { a.target = '_blank'; a.rel = 'noopener'; }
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
    if (e.target === overlay || closest(e, '.palette-esc')) hide();
  });

  input.addEventListener('input', () => render(input.value));

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const node = results.querySelectorAll<HTMLElement>('.palette-item')[active];
      if (node) go(node, e.metaKey || e.ctrlKey);
    } else if (e.key === 'Escape') { e.preventDefault(); hide(); }
    // The box is a dialog: Tab has nowhere else to go, the arrows move.
    else if (e.key === 'Tab') e.preventDefault();
  });

  results.addEventListener('click', (e) => {
    const node = closest(e, '.palette-item');
    if (!node) return;
    e.preventDefault();
    go(node, e.metaKey || e.ctrlKey);
  });

  results.addEventListener('mousemove', (e) => {
    const node = closest(e, '.palette-item');
    if (node) setActive(Number(node.dataset.i));
  });

  document.addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '');

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (open) hide(); else show();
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
    button.addEventListener('click', () => { if (open) hide(); else show(); });
  }

  // Nothing on this page needs the palette? It still works — it is a
  // site-wide index, not a per-page widget.
  return { show, hide };
}
