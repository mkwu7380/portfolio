// Portfolio — Michael Chun Kin Wu
// Filters, mobile nav, scroll reveal, nav shadow.

(function () {
  'use strict';

  /* ---------- Nav scrolled state ---------- */
  var nav = document.getElementById('nav');
  function onScroll() {
    if (nav) nav.classList.toggle('scrolled', window.scrollY > 12);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile nav ---------- */
  var toggle = document.getElementById('navToggle');
  var links = document.getElementById('navLinks');
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        links.classList.remove('open');
        toggle.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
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

  /* ---------- Scroll reveal ---------- */
  var revealTargets = document.querySelectorAll(
    '.tl-item, .card, .stack-card, .agent, .edu-item, .contact-card'
  );

  function showAll() {
    revealTargets.forEach(function (el) { el.classList.add('in', 'force'); });
  }

  if ('IntersectionObserver' in window) {
    revealTargets.forEach(function (el, i) {
      el.classList.add('reveal');
      // stagger within a row
      var row = Math.floor(i / 2);
      el.style.transitionDelay = (row % 2 === 0 ? 0 : 70) + 'ms';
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

  /* ---------- Footer year ---------- */
  var foot = document.querySelector('.footer-inner p');
  if (foot) {
    foot.innerHTML = '© ' + new Date().getFullYear() +
      ' Michael Chun Kin Wu · Built with plain HTML, CSS and JS.';
  }
})();
