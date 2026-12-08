// Portfolio — Michael Chun Kin Wu
// Nav state, mobile menu, filters, scroll-spy, reveal, and the Three.js hero.

(function () {
  'use strict';

  /* ---------- Nav scrolled state ---------- */
  var nav = document.getElementById('nav');
  function onScroll() {
    if (nav) nav.classList.toggle('is-stuck', window.scrollY > 12);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Skip link ----------
     :focus can be unreliable in headless/embedded webviews, so the
     visible state is also driven explicitly by focus/blur. */
  var skip = document.querySelector('.skip-link');
  if (skip) {
    skip.addEventListener('focus', function () { skip.classList.add('is-focused'); });
    skip.addEventListener('blur', function () { skip.classList.remove('is-focused'); });
  }

  /* ---------- Mobile nav ---------- */
  var toggle = document.getElementById('navToggle');
  var links = document.getElementById('navLinks');
  function closeMenu() {
    if (!links || !toggle) return;
    links.classList.remove('open');
    toggle.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
  }
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') closeMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });
  }

  /* ---------- Scroll spy — mark the current section in the nav ---------- */
  var navAnchors = Array.prototype.slice.call(
    document.querySelectorAll('.nav-links a[href^="#"]')
  );
  var spyTargets = navAnchors
    .map(function (a) {
      var id = a.getAttribute('href').slice(1);
      var el = document.getElementById(id);
      return el ? { link: a, el: el } : null;
    })
    .filter(Boolean);

  if (spyTargets.length && 'IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navAnchors.forEach(function (a) { a.classList.remove('is-active'); });
        var match = spyTargets.filter(function (s) { return s.el === entry.target; })[0];
        if (match) match.link.classList.add('is-active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    spyTargets.forEach(function (s) { spy.observe(s.el); });
  }

  /* ---------- Project filters ---------- */
  var filterBar = document.getElementById('filters');
  var cardsWrap = document.getElementById('cards');
  if (filterBar && cardsWrap) {
    var chips = filterBar.querySelectorAll('.chip');
    var cards = cardsWrap.querySelectorAll('.card');

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        chips.forEach(function (c) { c.classList.remove('is-active'); });
        chip.classList.add('is-active');

        var want = chip.getAttribute('data-filter');
        cards.forEach(function (card) {
          var cats = (card.getAttribute('data-cat') || '').split(/\s+/);
          var show = (want === 'all') || cats.indexOf(want) !== -1;
          card.classList.toggle('hidden', !show);
        });
      });
    });
  }

  /* ---------- Scroll reveal ----------
     The markup already carries .reveal on every animatable block, so this
     just adds .in when it scrolls into view. */
  var revealTargets = document.querySelectorAll('.reveal');

  function showAll() {
    revealTargets.forEach(function (el) { el.classList.add('in', 'force'); });
  }

  if ('IntersectionObserver' in window) {
    revealTargets.forEach(function (el, i) {
      el.classList.add('reveal');
      var row = Math.floor(i / 2);
      el.style.transitionDelay = (row % 2 === 0 ? 0 : 60) + 'ms';
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

    revealTargets.forEach(function (el) { io.observe(el); });

    /* A background/hidden tab never runs IntersectionObserver callbacks, which
       would leave the page blank. Reveal on the spot once the tab is visible. */
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        revealTargets.forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (r.top < window.innerHeight && r.bottom > 0) {
            el.classList.add('in');
            io.unobserve(el);
          }
        });
      }
    });

    /* Final safety net: never leave content hidden. */
    window.setTimeout(showAll, 4000);
  } else {
    revealTargets.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Three.js hero ---------- */
  var stage = document.getElementById('heroStage');
  if (stage) {
    var outCadence = document.getElementById('outCadence');
    var fallback = document.getElementById('stageFallback');

    // No WebGL (or the module failed to load): swap the interactive rig for
    // a static readout rather than leaving a dead box.
    function showFallback() {
      stage.setAttribute('data-fallback', '1');
      var labels = stage.querySelectorAll('.stage-label, .stage-readout');
      for (var i = 0; i < labels.length; i++) labels[i].style.display = 'none';
      if (fallback) fallback.hidden = false;
    }
    var outStride = document.getElementById('outStride');
    var outContact = document.getElementById('outContact');

    import('./hero-scene.js')
      .then(function (mod) {
        var scene = mod.createGaitScene(stage, {
          onTelemetry: function (t) {
            if (outCadence) outCadence.textContent = t.cadence;
            if (outStride) outStride.textContent = t.stride;
            if (outContact) {
              outContact.textContent = t.contact;
              outContact.style.color = t.contact === 'CONTACT' ? 'var(--accent)' : '';
            }
          },
        });
        if (!scene) {
          showFallback();
        } else {
          stage.setAttribute('data-ready', '1');
        }
      })
      .catch(showFallback);
  }

  /* ---------- Footer year ---------- */
  var footYear = document.querySelector('.footer-inner .year');
  if (footYear) footYear.textContent = new Date().getFullYear();
})();
