/* Portfolio — own projects
 *
 * The globe is the visual for the three systems in this section. It carries
 * exactly one marker — Hong Kong — because that is the only location the
 * source material supports: every one of these systems runs on one machine
 * here. No invented offices, no invented geography.
 *
 * WebGL is optional. If the module or the context is unavailable the stage
 * is replaced by a static panel, so the section never collapses into a
 * blank box.
 */

const MARKERS = [
  { lon: 114.17, lat: 22.32, label: 'Hong Kong' },
];

export async function initOwnProjects() {
  const stage = document.getElementById('globeStage');
  if (!stage) return;

  const fallback = document.getElementById('globeFallback');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const fail = () => {
    stage.hidden = true;
    if (fallback) fallback.hidden = false;
    // The "drag to rotate" hint is a lie once the canvas is gone.
    const cap = stage.parentElement && stage.parentElement.querySelector('.globe-hint');
    if (cap) cap.hidden = true;
  };

  let createGlobeScene = null;
  try {
    // Version the specifier: the module URL is cached aggressively, and a
    // stale globe module silently keeps an old projection after a deploy.
    ({ createGlobeScene } = await import('./globe-scene.js?v=4'));
  } catch (_) {
    fail();
    return;
  }
  if (typeof createGlobeScene !== 'function') {
    fail();
    return;
  }

  let scene = null;
  try {
    scene = createGlobeScene(stage, { reducedMotion: reduced, markers: MARKERS });
  } catch (_) {
    scene = null;
  }
  if (!scene) {
    fail();
    return;
  }

  if (fallback) fallback.hidden = true;
  stage.classList.add('is-live');

  // The globe is decorative enough to leave off screen: stop rendering it
  // once the section scrolls away, and resume when it comes back.
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => scene.setRunning(entry.isIntersecting));
    }, { rootMargin: '150px 0px' });
    io.observe(stage);
  }

  // Keyboard users get the same rotation the pointer gets. The arrows are a
  // convenience on top of the auto-rotation, not the only way to see it.
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      scene.setIdle(false);
      scene.nudge(e.key === 'ArrowLeft' ? -0.16 : 0.16);
    }
  });
}
