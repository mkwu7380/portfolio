/* Work page — the catalogue workspace.
 *
 * Filtering, searching and sorting all write back to the URL, so a
 * filtered view can be shared, bookmarked and reached with the back
 * button.
 */

import { CATEGORIES } from './data/projects.js';

export function initWork() {
  const grid = document.getElementById('workGrid');
  if (grid) {
    const cards = Array.from(grid.querySelectorAll('.card'));
    const filtersEl = document.getElementById('workFilters');
    const searchEl = document.getElementById('workSearch');
    const clearEl = document.getElementById('workClear');
    const countEl = document.getElementById('workCount');
    const sortEl = document.getElementById('workSort');
    const emptyEl = document.getElementById('workEmpty');
    const resetEl = document.getElementById('workReset');
    const viewGrid = document.getElementById('viewGrid');
    const viewList = document.getElementById('viewList');

    /* ------------------------------------------------------- URL state */
    const state = {
      cat: new Set(),
      q: '',
      sort: 'index',
      view: 'grid',
    };

    function readUrl() {
      const p = new URLSearchParams(window.location.search);
      const cat = p.get('cat');
      if (cat) cat.split(',').filter(Boolean).forEach((c) => state.cat.add(c));
      state.q = p.get('q') || '';
      state.sort = p.get('sort') || 'index';
      state.view = p.get('view') === 'list' ? 'list' : 'grid';
      // A tag filter arrives as ?tag=Swift from the stack cross-links.
      const tag = p.get('tag');
      if (tag) state.q = state.q ? `${state.q} ${tag}` : tag;
    }

    function writeUrl(push) {
      const p = new URLSearchParams();
      if (state.cat.size) p.set('cat', Array.from(state.cat).join(','));
      if (state.q) p.set('q', state.q);
      if (state.sort !== 'index') p.set('sort', state.sort);
      if (state.view !== 'grid') p.set('view', state.view);
      const qs = p.toString();
      const url = window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash;
      if (push) window.history.pushState(null, '', url);
      else window.history.replaceState(null, '', url);
    }

    /* ------------------------------------------------------- filters UI */
    function buildFilters() {
      if (!filtersEl) return;
      const counts = {};
      for (const c of CATEGORIES) counts[c.key] = 0;
      cards.forEach((card) => {
        (card.dataset.cat || '').split(' ').filter(Boolean).forEach((k) => {
          counts[k] = (counts[k] || 0) + 1;
        });
      });

      const all = document.createElement('button');
      all.type = 'button';
      all.className = 'chip chip-filter is-active';
      all.dataset.cat = '';
      all.textContent = `All ${cards.length}`;
      filtersEl.appendChild(all);

      for (const c of CATEGORIES) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip chip-filter';
        b.dataset.cat = c.key;
        b.textContent = `${c.label} ${counts[c.key] || 0}`;
        filtersEl.appendChild(b);
      }

      filtersEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.chip-filter');
        if (!btn) return;
        const key = btn.dataset.cat;
        if (!key) state.cat.clear();
        else if (state.cat.has(key)) state.cat.delete(key);
        else state.cat.add(key);
        // "All" and individual categories are mutually exclusive states.
        syncFilterChips();
        apply();
        writeUrl(true);
      });
    }

    function syncFilterChips() {
      if (!filtersEl) return;
      filtersEl.querySelectorAll('.chip-filter').forEach((b) => {
        const key = b.dataset.cat;
        const on = key ? state.cat.has(key) : state.cat.size === 0;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    }

    /* --------------------------------------------------------- matching */
    function haystack(card) {
      if (card._hay) return card._hay;
      card._hay = (card.textContent || '').toLowerCase().replace(/\s+/g, ' ');
      return card._hay;
    }

    function matches(card) {
      const cat = (card.dataset.cat || '').split(' ').filter(Boolean);
      if (state.cat.size && !cat.some((c) => state.cat.has(c))) return false;
      if (state.q) {
        const terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
        const hay = haystack(card);
        if (!terms.every((t) => hay.includes(t))) return false;
      }
      return true;
    }

    const titleOf = (c) => (c.querySelector('h3') || {}).textContent || '';

    function apply() {
      const visible = cards.filter(matches);

      const sorted = visible.slice();
      if (state.sort === 'az') sorted.sort((a, b) => titleOf(a).localeCompare(titleOf(b)));
      else if (state.sort === 'za') sorted.sort((a, b) => titleOf(b).localeCompare(titleOf(a)));
      else if (state.sort === 'cat') {
        sorted.sort((a, b) => {
          const ac = (a.dataset.cat || '').split(' ')[0];
          const bc = (b.dataset.cat || '').split(' ')[0];
          return ac === bc ? titleOf(a).localeCompare(titleOf(b)) : ac.localeCompare(bc);
        });
      }

      // Re-order in the DOM so the visual order matches the sort order.
      const frag = document.createDocumentFragment();
      sorted.forEach((c) => frag.appendChild(c));
      grid.appendChild(frag);

      cards.forEach((c) => {
        const on = visible.includes(c);
        c.classList.toggle('is-hidden', !on);
        c.setAttribute('aria-hidden', on ? 'false' : 'true');
      });

      if (countEl) {
        countEl.textContent = visible.length === cards.length
          ? `${cards.length} projects`
          : `Showing ${visible.length} of ${cards.length}`;
      }
      if (emptyEl) emptyEl.hidden = visible.length > 0;
      if (clearEl) clearEl.hidden = !state.q;
    }

    /* ------------------------------------------------------------ wiring */
    if (searchEl) {
      searchEl.value = state.q;
      let t = null;
      searchEl.addEventListener('input', () => {
        state.q = searchEl.value.trim();
        window.clearTimeout(t);
        t = window.setTimeout(() => { apply(); writeUrl(false); }, 120);
      });
    }

    if (clearEl) {
      clearEl.addEventListener('click', () => {
        state.q = '';
        if (searchEl) { searchEl.value = ''; searchEl.focus(); }
        apply();
        writeUrl(true);
      });
    }

    if (resetEl) {
      resetEl.addEventListener('click', () => {
        state.cat.clear();
        state.q = '';
        if (searchEl) searchEl.value = '';
        syncFilterChips();
        apply();
        writeUrl(true);
      });
    }

    if (sortEl) {
      sortEl.value = state.sort;
      sortEl.addEventListener('change', () => {
        state.sort = sortEl.value;
        apply();
        writeUrl(true);
      });
    }

    function setView(v) {
      state.view = v;
      grid.dataset.view = v;
      if (viewGrid) { viewGrid.classList.toggle('is-active', v === 'grid'); viewGrid.setAttribute('aria-pressed', String(v === 'grid')); }
      if (viewList) { viewList.classList.toggle('is-active', v === 'list'); viewList.setAttribute('aria-pressed', String(v === 'list')); }
      if (typeof syncExpandables === 'function') syncExpandables();
    }
    if (viewGrid) viewGrid.addEventListener('click', () => { setView('grid'); writeUrl(true); });
    if (viewList) viewList.addEventListener('click', () => { setView('list'); writeUrl(true); });

    window.addEventListener('popstate', () => {
      state.cat.clear();
      state.q = '';
      state.sort = 'index';
      state.view = 'grid';
      readUrl();
      if (searchEl) searchEl.value = state.q;
      if (sortEl) sortEl.value = state.sort;
      syncFilterChips();
      setView(state.view);
      syncExpandables();
      apply();
    });

    /* --------------------------------------------- deep link to a card */
    function focusCard() {
      const id = window.location.hash.replace('#', '');
      if (!id) return;
      const card = document.getElementById(id);
      if (!card) return;
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card.classList.add('is-highlight');
      window.setTimeout(() => card.classList.remove('is-highlight'), 2600);
    }

    /* ----------------------------------------- expandable card detail */
    // In grid view a card shows the headline and the stack; the detail
    // sits behind a disclosure so the catalogue can be scanned quickly.
    // In list view everything is already visible, so the control is
    // hidden. Without JavaScript the detail is simply always shown.
    const expandables = [];
    cards.forEach((card, n) => {
      const list = card.querySelector('.card-list');
      if (!list) return;

      const id = `detail-${card.id || n}`;
      list.id = id;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'card-expand';
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', id);
      btn.innerHTML = '<span>Details</span><span class="card-expand-mark" aria-hidden="true"></span>';

      btn.addEventListener('click', () => {
        const open = card.classList.toggle('is-expanded');
        btn.setAttribute('aria-expanded', String(open));
        // The list carries the hidden attribute, so it is updated here
        // rather than waiting for the next view sync.
        list.hidden = !open;
      });

      list.parentNode.insertBefore(btn, list);
      expandables.push({ card, btn, list });
    });

    function syncExpandables() {
      const listView = grid.dataset.view === 'list';
      expandables.forEach((e) => {
        // In list view the whole card is on screen, so the detail is
        // always visible and the control has nothing to do.
        e.btn.hidden = listView;
        e.list.hidden = listView ? false : !e.card.classList.contains('is-expanded');
      });
    }

    buildFilters();
    readUrl();
    if (searchEl) searchEl.value = state.q;
    if (sortEl) sortEl.value = state.sort;
    syncFilterChips();
    setView(state.view);
    syncExpandables();
    apply();
    writeUrl(false);

    window.addEventListener('hashchange', focusCard);
    if (window.location.hash) window.setTimeout(focusCard, 260);
  }
}
