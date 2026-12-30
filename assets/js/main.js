/* Portfolio — Michael Chun Kin Wu
 *
 * Shared behaviour for every page. Each page declares itself with
 * <body data-page="..."> and every module checks that before wiring up,
 * so nothing assumes another page exists.
 */

// Tells the inline head watchdog that the real script arrived, so it does
// not strip the .js opt-in and re-show content that was about to animate in.
window.__mkBooted = true;

/* Every module rides the stamp main.js was loaded with. A change to any file
 * under assets/js moves that stamp, so one deploy can never leave a page
 * running half an old bundle — which is exactly what a fixed `?v=13` did. */
const STAMP = new URL(import.meta.url).searchParams.get('v') || '';
const mod = (path) => import(`${path}${STAMP ? `?v=${STAMP}` : ''}`);

const [
  { initTransition }, { initPalette }, { initPlay },
  { initFitForm }, { initWalk },
] = await Promise.all([
  mod('./page-transition.js'), mod('./palette.js'), mod('./play.js'),
  mod('./fit-form.js'), mod('./walk.js'),
]);

const page = document.body.dataset.page || 'index';

/* ------------------------------------------------------------------ nav */
function initNav() {
  const nav = document.getElementById('nav');
  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');
  if (!toggle || !links) return;

  const setOpen = (open) => {
    links.classList.toggle('open', open);
    toggle.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
    document.body.classList.toggle('nav-open', open);
  };

  toggle.addEventListener('click', () => {
    setOpen(!links.classList.contains('open'));
  });

  links.addEventListener('click', (e) => {
    if (e.target.closest('a')) setOpen(false);
  });

  // A tap beside the menu, a scroll or the search box puts it away.
  const away = () => { if (links.classList.contains('open')) setOpen(false); };
  document.addEventListener('pointerdown', (e) => { if (!nav.contains(e.target)) away(); });
  window.addEventListener('scroll', away, { passive: true });
  document.getElementById('navSearch')?.addEventListener('click', away);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && links.classList.contains('open')) {
      setOpen(false);
      toggle.focus();
    }
  });

  // The mobile panel must not survive a resize to desktop.
  const mq = window.matchMedia('(min-width: 861px)');
  const onChange = () => { if (mq.matches) setOpen(false); };
  if (mq.addEventListener) mq.addEventListener('change', onChange);
  else mq.addListener(onChange);
}

/* The fixed nav gains a hairline once the page scrolls. */
function initNavStuck() {
  const nav = document.getElementById('nav');
  if (!nav) return;
  // Over the Earth the bar is see-through and takes the scene's ink colour,
  // which turns white when the walk reaches the night.
  const walk = document.querySelector('[data-walk]');
  const onScroll = () => {
    // Only the home scene stays put while the page moves. On the other pages
    // the heading scrolls under the bar, so the bar turns solid at once.
    const over = !!walk && !walk.classList.contains('is-flat')
      && (walk.dataset.walk === 'home'
        ? walk.getBoundingClientRect().bottom > nav.offsetHeight
        : window.scrollY <= 12);
    nav.classList.toggle('on-walk', over);
    nav.classList.toggle('is-stuck', !over && window.scrollY > 12);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* Mark the current page in the nav. The body carries the file name while
   the nav uses a shorter key, so they are mapped here. */
function initActiveNav() {
  const key = page === 'index' ? 'home' : page;
  document.querySelectorAll('[data-nav]').forEach((a) => {
    if (a.dataset.nav === key) {
      a.setAttribute('aria-current', 'page');
      a.classList.add('is-active');
    }
  });
}

/* --------------------------------------------------------------- reveals */
function initReveals() {
  const items = document.querySelectorAll('.reveal');
  if (!items.length) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const show = (el) => el.classList.add('in');

  if (reduced) {
    items.forEach(show);
    return;
  }

  // Progressive enhancement: the markup only hides when JS is on, so a
  // failed script can never leave content permanently invisible.
  document.documentElement.classList.add('js');

  const showAll = () => items.forEach(show);

  if (!('IntersectionObserver' in window)) { showAll(); return; }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        show(entry.target);
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

  items.forEach((el) => io.observe(el));

  // A hidden tab never runs IntersectionObserver callbacks, so anything
  // scrolled past in the background would stay hidden.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) showAll();
  });

  // Final safety net: never leave content hidden.
  window.setTimeout(showAll, 3000);
}

/* ------------------------------------------------------------ skip link */
function initSkipLink() {
  const link = document.querySelector('.skip-link');
  if (!link) return;
  // :focus can be unreliable in headless/embedded webviews, so the visible
  // state is driven explicitly as well.
  link.addEventListener('focus', () => link.classList.add('is-focused'));
  link.addEventListener('blur', () => link.classList.remove('is-focused'));
}

/* ---------------------------------------------------------------- footer */
function initFooterYear() {
  const y = document.querySelector('.footer-inner .year');
  if (y) y.textContent = String(new Date().getFullYear());
}

/* ------------------------------------------------------------- copy bits */
/* Copy-to-clipboard on any [data-copy] button. Used on the contact page. */
function initCopyButtons() {
  // The fallback message has to name the right modifier key.
  const mac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
  const modKey = mac ? '\u2318' : 'Ctrl';

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    const value = btn.dataset.copy;
    // The button carries the label itself; a nested label element wins
    // when one is present.
    const label = btn.querySelector('[data-copy-label]') || btn;
    const original = label.textContent;

    btn.addEventListener('click', async (e) => {
      // The button can sit inside a link, so the click must not also
      // activate the link.
      e.preventDefault();
      e.stopPropagation();

      let ok = false;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(value);
          ok = true;
        }
      } catch (_) { ok = false; }

      if (!ok) {
        // Fall back to a selection copy. If even that is refused, leave
        // the value selected so the visitor can copy it by hand.
        try {
          const ta = document.createElement('textarea');
          ta.value = value;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.top = '-1000px';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          ta.setSelectionRange(0, value.length);
          ok = document.execCommand('copy');
          if (!ok) {
            // Keep the selection alive for a manual copy.
            window.getSelection().removeAllRanges();
            const range = document.createRange();
            range.selectNodeContents(ta);
            const sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(range);
          }
          document.body.removeChild(ta);
        } catch (_) { ok = false; }
      }

      label.textContent = ok ? 'Copied' : `Press ${modKey}C`;
      btn.classList.add(ok ? 'is-copied' : 'is-failed');
      btn.setAttribute('title', ok ? 'Copied' : `Copy failed \u2014 select the text and press ${modKey}C`);
      window.setTimeout(() => {
        label.textContent = original;
        btn.classList.remove('is-copied', 'is-failed');
        btn.removeAttribute('title');
      }, 1800);
    });
  });
}

/* --------------------------------------------------------------- search */
function initSearchHint() {
  const hint = document.getElementById('navSearchHint');
  if (!hint) return;
  const mac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
  hint.textContent = mac ? '⌘K' : 'Ctrl K';
}

/* ------------------------------------------------------------------ boot */
initNav();
initNavStuck();
initActiveNav();
initReveals();
initSkipLink();
initFooterYear();
initCopyButtons();
initSearchHint();
initPalette({ page });
initTransition();

// Page-specific behaviour. Each of these no-ops when its markup is
// absent, so the same shared bundle serves every page.
initPlay();
if (page === 'contact') initFitForm();
initWalk();
