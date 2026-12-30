/* Portfolio — page transition
 *
 * A paper sheet rises over the page on the way out and keeps rising off
 * the top on the way in, so the two halves read as one continuous
 * movement. The sheet carries the same hairline grid and black
 * rule used elsewhere on the site, with a dashed measuring edge that ticks
 * like a footfall.
 *
 * How it is wired:
 *   - Outgoing: a click on a same-origin link is intercepted, the sheet
 *     covers the page, and only then does the navigation happen.
 *   - Incoming: the new document boots with a flat paper panel (added by
 *     an inline script in the head, so it is painted before anything
 *     else), the WebGL sheet takes over from it seamlessly, and the sheet
 *     lifts off the top.
 *   - Back / forward: the same sheet is drawn into the outgoing snapshot
 *     and lifted on the way back in.
 *
 * Progressive enhancement throughout: without WebGL the visitor gets the
 * browser's own cross-document transition instead, and with reduced
 * motion the links simply behave like ordinary links.
 */

const FLAG = 'mk-pt';          // sessionStorage marker: "a transition is coming"
const DUR = { cover: 420, reveal: 560 };
const EASE = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform vec2  uRes;
  uniform float uProgress;   // 0 -> 1, the sheet travels with it
  uniform float uMode;       // 0 = cover (growing), 1 = reveal (lifting)
  uniform vec3  uPaper;
  uniform vec3  uRule;
  uniform vec3  uAccent;

  void main() {
    vec2 uv = vUv;

    // The front runs diagonally so the movement reads as a sheet being
    // pulled across, not a plain rectangle sliding in.
    float t = uv.y * 0.96 + uv.x * 0.22;

    float front = mix(-0.30, 1.30, uProgress);
    float aa = fwidth(t) * 1.1;

    float below = smoothstep(front + aa, front - aa, t);  // 1 under the front
    float above = smoothstep(front - aa, front + aa, t);  // 1 over the front
    float cover = mix(below, above, uMode);

    // Hairline technical grid on the sheet itself.
    vec2 g = uv * uRes / 26.0;
    vec2 gg = abs(fract(g) - 0.5);
    float gline = 1.0 - smoothstep(0.0, fwidth(g.x) * 1.3, min(gg.x, gg.y));

    vec3 col = mix(uPaper, uRule, gline * 0.55);

    // Leading rule, dashed like a measuring tape.
    float edgeDist = abs(t - front);
    float edge = 1.0 - smoothstep(0.0, aa * 2.0, edgeDist);
    float dash = step(0.40, fract(uv.x * uRes.x / 18.0));
    col = mix(col, uAccent, edge * dash);

    // A soft lift just behind the edge so the sheet has some depth.
    float soft = 1.0 - smoothstep(0.0, aa * 16.0, edgeDist);
    col = mix(col, uRule, soft * 0.30);

    float alpha = max(cover, edge * dash * 0.85);
    gl_FragColor = vec4(col, alpha);
  }
`;

let stage = null;
let THREE = null;
let revealed = false;

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (err) {
    return false;
  }
}

/* --------------------------------------------------------- the stage */
function makeStage() {
  if (!THREE) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch (err) {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.style.cssText =
    'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9998;display:none';

  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uRes: { value: new THREE.Vector2(1, 1) },
      uProgress: { value: 0 },
      uMode: { value: 0 },
      uPaper: { value: new THREE.Color(0xf4f4f4) },
      uRule: { value: new THREE.Color(0xd6d6d6) },
      uAccent: { value: new THREE.Color(0x000000) },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  // The quad is drawn by the vertex shader straight to the screen, so it
  // must not be culled against the camera frustum.
  quad.frustumCulled = false;
  scene.add(quad);

  const s = { renderer, scene, camera, material, raf: null, mounted: false };

  s.resize = function () {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    material.uniforms.uRes.value.set(w, h);
  };
  s.resize();

  s.mount = function () {
    if (s.mounted) return;
    document.body.appendChild(renderer.domElement);
    s.mounted = true;
  };
  s.hide = function () {
    renderer.domElement.style.display = 'none';
  };

  /* Paint a single frame at a given progress/mode. Used to draw the
     covered state into an outgoing snapshot for back/forward. */
  s.paint = function (mode, progress) {
    const u = material.uniforms;
    u.uMode.value = mode;
    u.uProgress.value = progress;
    s.mount();
    renderer.domElement.style.display = 'block';
    renderer.render(scene, camera);
  };

  s.run = function (opts) {
    const u = material.uniforms;
    u.uMode.value = opts.mode;
    u.uProgress.value = opts.from;
    s.mount();
    renderer.domElement.style.display = 'block';
    const start = performance.now();
    if (s.raf) cancelAnimationFrame(s.raf);
    const step = function (now) {
      const t = Math.min(1, (now - start) / opts.duration);
      u.uProgress.value = opts.from + (opts.to - opts.from) * EASE(t);
      renderer.render(scene, camera);
      if (t < 1) {
        s.raf = requestAnimationFrame(step);
      } else {
        s.raf = null;
        if (opts.done) opts.done();
      }
    };
    s.raf = requestAnimationFrame(step);
  };

  window.addEventListener('resize', s.resize, { passive: true });
  return s;
}

/* Load Three.js without letting a failure take the module down with it.
   A static import at the top of the file would abort the whole module
   before the fallback below could ever run. */
async function loadThree() {
  try {
    const mod = await import('../vendor/three.module.min.js');
    THREE = mod;
  } catch (err) {
    THREE = null;
  }
}

/* --------------------------------------------------- native fallback */
/* Where the browser cannot draw the sheet, its own cross-document
   transition is used instead. It is injected rather than shipped in the
   stylesheet so that the two never fight each other. */
function enableNativeTransition() {
  const style = document.createElement('style');
  style.textContent = `
@view-transition { navigation: auto; }
::view-transition-old(root) {
  animation: mk-pt-out 260ms cubic-bezier(.4,0,.2,1) both;
}
::view-transition-new(root) {
  animation: mk-pt-in 320ms cubic-bezier(.4,0,.2,1) both;
}
@keyframes mk-pt-out {
  to { transform: translateY(-4%); opacity: 0; }
}
@keyframes mk-pt-in {
  from { transform: translateY(3%); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  ::view-transition-old(root), ::view-transition-new(root) { animation: none; }
}`;
  document.head.appendChild(style);
}

/* ---------------------------------------------------------- outgoing */
function isPageLink(a) {
  if (!a || !a.getAttribute) return false;
  if (a.hasAttribute('download')) return false;
  if (a.target && a.target !== '_self') return false;
  const href = a.getAttribute('href');
  if (!href) return false;
  if (/^(#|mailto:|tel:|javascript:)/i.test(href)) return false;
  try {
    const url = new URL(a.href, window.location.href);
    if (url.origin !== window.location.origin) return false;
    if (url.pathname === window.location.pathname && url.search === window.location.search) return false;
    // A file such as the CV may download, and then this page never leaves.
    if (!/(\/|\.html)$/.test(url.pathname)) return false;
    return true;
  } catch (err) {
    return false;
  }
}

function wireLinks() {
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (reducedMotion()) return;
    if (!stage) return;

    var a = e.target.closest ? e.target.closest('a') : null;
    if (!a || !isPageLink(a)) return;

    e.preventDefault();

    try {
      sessionStorage.setItem(FLAG, String(Date.now()));
    } catch (err) { /* private mode — the transition still plays */ }

    var navigated = false;
    var go = function () {
      if (navigated) return;
      navigated = true;
      window.location.href = a.href;
    };

    stage.run({
      mode: 0,
      from: 0,
      to: 1,
      duration: DUR.cover,
      done: go,
    });

    // If the tab is backgrounded the animation frames stop, so the
    // navigation must not be left waiting for a frame that never comes.
    window.setTimeout(go, DUR.cover + 400);
  });
}

/* ---------------------------------------------------------- incoming */
function clearBoot() {
  document.documentElement.classList.remove('pt-boot');
}

function playReveal() {
  if (revealed) return;
  revealed = true;

  if (!stage) {
    clearBoot();
    return;
  }

  // Draw the covered frame before dropping the flat boot panel, so the
  // handover never shows the page underneath.
  stage.paint(1, 0);
  clearBoot();

  stage.run({
    mode: 1,
    from: 0,
    to: 1,
    duration: DUR.reveal,
    done: function () { stage.hide(); },
  });

  // Waking a backgrounded tab or losing the frame loop must never leave
  // the sheet parked over the page: force it off once reveal is due.
  window.setTimeout(function () { if (stage) stage.hide(); }, DUR.reveal + 500);
}

/* -------------------------------------------------------- back/forward */
/* The sheet is drawn into the outgoing snapshot, so going back looks
   like the sheet lifting off the page it came from. */
function wireHistory() {
  window.addEventListener('pageswap', function (e) {
    if (e.viewTransition) return;   // the browser is driving it
    if (reducedMotion() || !stage) return;
    stage.paint(1, 0);
  });

  window.addEventListener('pagereveal', function (e) {
    if (e.viewTransition) return;   // the browser is driving it
    if (reducedMotion()) { clearBoot(); return; }
    // pagereveal also fires on a plain first load, where nothing is
    // travelling between documents. Without this guard the sheet mounts
    // and never lifts, leaving the whole page hidden behind it.
    if (!window.__ptArrive) return;
    revealed = false;
    playReveal();
  });

  // Fallback for browsers without pageswap / pagereveal.
  window.addEventListener('pagehide', function (e) {
    if (!e.persisted) return;
    if (reducedMotion() || !stage) return;
    stage.paint(1, 0);
  });

  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    if (reducedMotion()) return;
    revealed = false;
    playReveal();
  });
}

/* ---------------------------------------------------------- boot */
async function boot() {
  var arriving = !!window.__ptArrive;

  if (reducedMotion()) {
    if (arriving) clearBoot();
    return;
  }

  if (!hasWebGL()) {
    // No WebGL: let the browser run its own transition.
    enableNativeTransition();
    if (arriving) clearBoot();
    return;
  }

  await loadThree();
  if (!THREE) {
    enableNativeTransition();
    if (arriving) clearBoot();
    return;
  }

  stage = makeStage();
  if (!stage) {
    enableNativeTransition();
    return;
  }

  if (arriving) {
    playReveal();
  } else {
    // Warm the renderer up while the visitor reads, so the first click is
    // instant. The canvas stays off screen until it is needed.
    stage.hide();
    const warm = function () { if (!stage) stage = makeStage(); };
    if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout: 2500 });
    else window.setTimeout(warm, 1200);
  }

  wireLinks();
  wireHistory();
}

export function initTransition() {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
}
