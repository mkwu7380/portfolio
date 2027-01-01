/* Portfolio — page transition
 *
 * The particle Earth opens up into a wall of dots that closes over the page;
 * on the next page the wall breaks from the middle and the dots fly past the
 * reader. The two halves read as one movement through the Earth.
 *
 * How it is wired:
 *   - Outgoing: a click on a same-origin link is intercepted, the wall
 *     covers the page, and only then does the navigation happen.
 *   - Incoming: the new document boots with a flat green panel (added by
 *     an inline script in the head, so it is painted before anything
 *     else), the WebGL wall takes over from it seamlessly, and the wall
 *     lifts off the top.
 *   - Back / forward: the same wall is drawn into the outgoing snapshot
 *     and lifted on the way back in.
 *
 * Progressive enhancement throughout: without WebGL the visitor gets the
 * browser's own cross-document transition instead, and with reduced
 * motion the links simply behave like ordinary links.
 */

import type * as Three from 'three';
import { closest } from './dom.js';
import { earthOnScreen } from './walk.js';

const FLAG = 'mk-pt';          // sessionStorage marker: "a transition is coming"
const DUR = { cover: 620, reveal: 720 };
const EASE = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Distance between two dots of the wall, in CSS pixels. */
const CELL = 18;

// Every dot knows its place on the wall. Its place on the Earth is the same
// point rolled round a ball, so the one unrolls into the other.
const VERT = /* glsl */ `
  attribute vec2 wall;       // -1..1 across the screen
  attribute float seed;
  uniform vec2  uRes;        // CSS pixels
  uniform float uDpr;
  uniform vec3  uEarth;      // where the page's own Earth is: x, y, radius
  uniform float uProgress;
  uniform float uMode;       // 0 = the wall closes, 1 = it breaks open
  varying float vShade;

  void main() {
    vec2 flat_ = wall * uRes * 0.5;
    vec3 at = vec3(flat_, 0.0);
    float size;
    vShade = 1.0;

    if (uMode < 0.5) {
      float open = smoothstep(0.22 + seed * 0.2, 0.78 + seed * 0.2, uProgress);
      float left = max(1.0 - open, 0.02);   // how much of the roll is left
      float lon = (wall.x + (seed - 0.5) * 0.3) * 3.14159 + uProgress * 1.6 * left;
      float lat = asin(clamp(wall.y, -1.0, 1.0));
      float r = uEarth.z * mix(1.0, 1.25, smoothstep(0.0, 0.6, uProgress));
      // Unrolled like a map, so the far side swings out instead of folding through.
      vec3 ball = r * vec3(cos(lat) * sin(lon * left) / left, sin(lat), cos(lat) * cos(lon * left));
      at = mix(ball + vec3(uEarth.xy, 0.0), at, open);
      vShade = mix(0.35 + 0.65 * smoothstep(-r, r, ball.z), 1.0, open);
      size = mix(0.3 * smoothstep(0.0, 0.18, uProgress), 1.6, smoothstep(0.5, 1.0, uProgress));
    } else {
      float wait = 0.38 * length(flat_) / length(uRes * 0.5) + seed * 0.12;
      float go = smoothstep(wait, wait + 0.5, uProgress);
      float turn = go * (seed - 0.5) * 1.6;
      at.x += sin(turn) * 160.0 * go;
      at.z = go * (260.0 + 420.0 * seed);
      size = 1.6 * (1.0 - go);
    }

    float near = uMode < 0.5 ? 1.0 : 900.0 / (900.0 - at.z);
    gl_Position = vec4(at.xy * near / (uRes * 0.5), 0.0, 1.0);
    gl_PointSize = size * near * ${CELL.toFixed(1)} * uDpr;
    if (size < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

const FRAG = /* glsl */ `
  uniform vec3 uInk;
  varying float vShade;
  void main() {
    float r = length(gl_PointCoord - 0.5), w = fwidth(r);
    float a = (1.0 - smoothstep(0.5 - w, 0.5, r)) * vShade;
    if (a < 0.02) discard;
    gl_FragColor = vec4(uInk, a);
  }
`;

interface Run { mode: number; from: number; to: number; duration: number; done?: () => void }
interface Sheet {
  mount(): void;
  hide(): void;
  paint(mode: number, progress: number): void;
  run(opts: Run): void;
}

let stage: Sheet | null = null;
let THREE: typeof Three | null = null;
let revealed = false;

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

/* --------------------------------------------------------- the stage */
function makeStage(): Sheet | null {
  if (!THREE) return null;

  let renderer: Three.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch {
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
      uDpr: { value: renderer.getPixelRatio() },
      uEarth: { value: new THREE.Vector3() },
      uProgress: { value: 0 },
      uMode: { value: 0 },
      // Written to the screen as it is, so it matches the boot panel's CSS colour.
      uInk: { value: new THREE.Color().setStyle(getComputedStyle(document.documentElement).getPropertyValue('--fill').trim(), THREE.LinearSRGBColorSpace) },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
  });

  const { BufferGeometry, Float32BufferAttribute } = THREE;
  const dots = new THREE.Points(new BufferGeometry(), material);
  // The vertex shader places the dots on the screen, so the camera must not cull them.
  dots.frustumCulled = false;
  scene.add(dots);

  /** One dot for every cell of the screen, with one row to spare on each side. */
  function fill(w: number, h: number) {
    const cols = Math.ceil(w / CELL) + 2, rows = Math.ceil(h / CELL) + 2;
    const wall: number[] = [], seed: number[] = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      wall.push(((i - (cols - 1) / 2) * CELL * 2) / w, ((j - (rows - 1) / 2) * CELL * 2) / h);
      seed.push(Math.random());
    }
    const g = new BufferGeometry();
    g.setAttribute('wall', new Float32BufferAttribute(wall, 2));
    g.setAttribute('seed', new Float32BufferAttribute(seed, 1));
    // three.js counts the dots by this attribute.
    g.setAttribute('position', new Float32BufferAttribute(new Float32Array(seed.length * 3), 3));
    dots.geometry.dispose();
    dots.geometry = g;
  }

  const u = material.uniforms;
  let raf = 0;
  let mounted = false;

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    u.uRes.value.set(w, h);
    fill(w, h);
  }
  resize();

  function mount() {
    if (mounted) return;
    document.body.appendChild(renderer.domElement);
    mounted = true;
  }
  function hide() {
    renderer.domElement.style.display = 'none';
  }

  /* Paint a single frame at a given progress/mode. Used to draw the
     covered state into an outgoing snapshot for back/forward. */
  function paint(mode: number, progress: number) {
    u.uMode.value = mode;
    u.uProgress.value = progress;
    mount();
    renderer.domElement.style.display = 'block';
    renderer.render(scene, camera);
  }

  /** Start from the page's own Earth, or from the middle when it is out of sight. */
  function aim() {
    const w = window.innerWidth, h = window.innerHeight, earth = earthOnScreen();
    if (earth) u.uEarth.value.set(earth.x - w / 2, h / 2 - earth.y, earth.r);
    else u.uEarth.value.set(0, 0, Math.min(w, h) * 0.3);
  }

  function run(opts: Run) {
    aim();
    u.uMode.value = opts.mode;
    u.uProgress.value = opts.from;
    mount();
    renderer.domElement.style.display = 'block';
    const start = performance.now();
    cancelAnimationFrame(raf);
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / opts.duration);
      u.uProgress.value = opts.from + (opts.to - opts.from) * EASE(t);
      renderer.render(scene, camera);
      if (t < 1) {
        raf = requestAnimationFrame(step);
      } else {
        opts.done?.();
      }
    };
    raf = requestAnimationFrame(step);
  }

  window.addEventListener('resize', resize, { passive: true });
  return { mount, hide, paint, run };
}

/* Load Three.js without letting a failure take the module down with it.
   A static import at the top of the file would abort the whole module
   before the fallback below could ever run. */
async function loadThree() {
  try {
    THREE = await import('../vendor/three.module.min.js');
  } catch {
    THREE = null;
  }
}

/* --------------------------------------------------- native fallback */
/* Where the browser cannot draw the wall, its own cross-document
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
function isPageLink(a: HTMLAnchorElement) {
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
  } catch {
    return false;
  }
}

function wireLinks() {
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (reducedMotion()) return;
    if (!stage) return;

    const a = closest<HTMLAnchorElement>(e, 'a');
    if (!a || !isPageLink(a)) return;

    e.preventDefault();

    try {
      sessionStorage.setItem(FLAG, String(Date.now()));
    } catch { /* private mode — the transition still plays */ }

    let navigated = false;
    const go = () => {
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
    done: () => stage?.hide(),
  });

  // Waking a backgrounded tab or losing the frame loop must never leave
  // the wall parked over the page: force it off once reveal is due.
  window.setTimeout(() => stage?.hide(), DUR.reveal + 500);
}

/* -------------------------------------------------------- back/forward */
/* The wall is drawn into the outgoing snapshot, so going back looks
   like the wall lifting off the page it came from. */
function wireHistory() {
  window.addEventListener('pageswap', (e) => {
    if (e.viewTransition) return;   // the browser is driving it
    if (reducedMotion() || !stage) return;
    stage.paint(1, 0);
  });

  window.addEventListener('pagereveal', (e) => {
    if (e.viewTransition) return;   // the browser is driving it
    if (reducedMotion()) { clearBoot(); return; }
    // pagereveal also fires on a plain first load, where nothing is
    // travelling between documents. Without this guard the wall mounts
    // and never lifts, leaving the whole page hidden behind it.
    if (!window.__ptArrive) return;
    revealed = false;
    playReveal();
  });

  // Fallback for browsers without pageswap / pagereveal.
  window.addEventListener('pagehide', (e) => {
    if (!e.persisted) return;
    if (reducedMotion() || !stage) return;
    stage.paint(1, 0);
  });

  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    if (reducedMotion()) return;
    revealed = false;
    playReveal();
  });
}

/* ---------------------------------------------------------- boot */
async function boot() {
  const arriving = !!window.__ptArrive;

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
    // The canvas stays off screen until the first click needs it.
    stage.hide();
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
