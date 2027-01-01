/* Portfolio — page transition
 *
 * The dots of the page's own Earth come loose and gather into a tree while
 * the page fades to paper; on the next page the wind takes the tree apart
 * and the page is there behind it.
 *
 * How it is wired:
 *   - Outgoing: a click on a same-origin link is intercepted, the tree
 *     grows, and only then does the navigation happen. The last frame is
 *     left in sessionStorage for the next page.
 *   - Incoming: the new document boots with that frame as its backdrop (set
 *     by an inline script in the head, so it is painted before anything
 *     else), then the WebGL tree takes its place and blows away.
 *   - Back / forward: the same tree is drawn into the outgoing snapshot
 *     and blows away on the way back in.
 *
 * Progressive enhancement throughout: without WebGL the visitor gets the
 * browser's own cross-document transition instead, and with reduced
 * motion the links simply behave like ordinary links.
 */

import type * as Three from 'three';
import { closest } from './dom.js';
import { growTree } from './tree.js';
import { earthOnScreen } from './walk.js';

const FLAG = 'mk-pt';          // sessionStorage marker: "a transition is coming"
const DUR = { cover: 860, reveal: 860 };
const EASE = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const VERT = /* glsl */ `
  attribute vec3 tree;       // root at 0, top at y = 1
  attribute vec3 ball;       // the same dot's place on a ball of radius 1
  attribute float leaf;      // 0 = wood, 1 = leaf
  attribute float seed;
  uniform vec2  uRes;        // CSS pixels
  uniform float uDpr;
  uniform float uTall;       // height of the tree, CSS pixels
  uniform vec3  uEarth;      // where the page's own Earth is: x, y, radius
  uniform float uProgress;
  uniform float uMode;       // 0 = the tree grows, 1 = the wind takes it
  varying float vShade;
  varying float vLeaf;

  vec3 spin(vec3 p, float a) {
    return vec3(p.x * cos(a) + p.z * sin(a), p.y, p.z * cos(a) - p.x * sin(a));
  }

  void main() {
    float grow = uMode < 0.5 ? uProgress : 1.0;
    vec3 stand = spin(tree, (1.0 - grow) * 1.5);
    vec3 at = vec3(stand.x, stand.y - 0.5, stand.z) * uTall;
    float size = mix(2.8, 2.6 + 2.8 * seed, leaf) * uTall / 480.0;
    vShade = mix(0.45, 1.0, smoothstep(-0.35, 0.3, stand.z + 0.12 * seed));
    vLeaf = leaf;

    if (uMode < 0.5) {
      // Wood first, from the ground up, then the leaves from the middle out.
      float wait = mix(0.10 + 0.22 * tree.y, 0.26 + 0.16 * length(tree.xz) + 0.12 * seed, leaf);
      float go = smoothstep(wait, wait + 0.5, uProgress);
      vec3 earth = spin(ball, uProgress * 1.2) * uEarth.z + vec3(uEarth.xy, 0.0);
      float loose = sin(go * 3.14159);
      at = mix(earth, at, go);
      at.x += loose * (seed - 0.5) * 0.35 * uTall;
      at.z += loose * 0.35 * uTall * seed;
      size *= smoothstep(0.0, 0.16, uProgress);
      vShade = mix(smoothstep(-0.2, 0.6, ball.z), vShade, go);
    } else {
      // A gust from the left: the crown goes first, the trunk last.
      float wait = mix(0.30 + 0.16 * (1.0 - tree.y), 0.16 * (stand.x + 0.5) + 0.24 * seed, leaf);
      float go = smoothstep(wait, wait + 0.56, uProgress), t = go * go;
      at.x += t * (0.7 + 0.8 * seed) * max(uRes.x, 700.0);
      at.y += t * (fract(seed * 7.3) - 0.3) * 0.55 * uRes.y + sin(go * 7.0 + seed * 6.3) * go * 26.0;
      at.z += t * 620.0 * fract(seed * 13.7);
      size *= 1.0 - smoothstep(0.55, 1.0, go);
    }

    float near = 1400.0 / (1400.0 - min(at.z, 1000.0));
    gl_Position = vec4(at.xy * near / (uRes * 0.5), 0.0, 1.0);
    gl_PointSize = size * near * uDpr;
    if (size < 0.05) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

const FRAG = /* glsl */ `
  uniform vec3 uLeaf;
  uniform vec3 uWood;
  varying float vShade;
  varying float vLeaf;
  void main() {
    float r = length(gl_PointCoord - 0.5), w = fwidth(r);
    float a = (1.0 - smoothstep(0.5 - w, 0.5, r)) * vShade;
    if (a < 0.02) discard;
    gl_FragColor = vec4(mix(uWood, uLeaf, vLeaf), a);
  }
`;

interface Run { mode: number; from: number; to: number; duration: number; done?: () => void }
interface Stage {
  mount(): void;
  hide(): void;
  paint(mode: number, progress: number): void;
  run(opts: Run): void;
  /** The finished tree on paper, as an image address. */
  still(): string;
}

let stage: Stage | null = null;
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
function makeStage(): Stage | null {
  if (!THREE) return null;

  let renderer: Three.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.style.cssText =
    'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9998;display:none';

  const css = getComputedStyle(document.documentElement);
  // Written to the screen as they are, so they match the page's own CSS colours.
  const colour = (name: string) => new THREE!.Color().setStyle(css.getPropertyValue(name).trim(), THREE!.LinearSRGBColorSpace);
  const paper = new THREE.Color(css.getPropertyValue('--paper').trim());

  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uRes: { value: new THREE.Vector2(1, 1) },
      uDpr: { value: renderer.getPixelRatio() },
      uTall: { value: 1 },
      uEarth: { value: new THREE.Vector3() },
      uProgress: { value: 0 },
      uMode: { value: 0 },
      uLeaf: { value: colour('--fill') },
      uWood: { value: colour('--bg-night') },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
  });

  const tree = growTree(), count = tree.seed.length;
  const ball = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    // Evenly over the ball, in an order that has nothing to do with the tree.
    const k = (i * 7919) % count, y = 1 - (2 * k + 1) / count, r = Math.sqrt(1 - y * y), a = k * 2.399963;
    ball.set([r * Math.cos(a), y, r * Math.sin(a)], i * 3);
  }
  const { BufferAttribute } = THREE, geometry = new THREE.BufferGeometry();
  geometry.setAttribute('tree', new BufferAttribute(tree.at, 3));
  geometry.setAttribute('ball', new BufferAttribute(ball, 3));
  geometry.setAttribute('leaf', new BufferAttribute(tree.leaf, 1));
  geometry.setAttribute('seed', new BufferAttribute(tree.seed, 1));
  // three.js counts the dots by this attribute.
  geometry.setAttribute('position', new BufferAttribute(tree.at, 3));
  const dots = new THREE.Points(geometry, material);
  // The vertex shader places the dots on the screen, so the camera must not cull them.
  dots.frustumCulled = false;
  scene.add(dots);

  const u = material.uniforms;
  let raf = 0;
  let mounted = false;

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    u.uRes.value.set(w, h);
    u.uTall.value = Math.min(h * 0.72, (w * 0.46) / tree.reach);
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

  /** One frame: the paper comes up behind the dots, or clears away. */
  function draw() {
    const p = u.uProgress.value, t = Math.min(1, Math.max(0, u.uMode.value ? (p - 0.12) / 0.5 : (p - 0.2) / 0.5));
    renderer.setClearColor(paper, u.uMode.value ? 1 - t : t);
    renderer.render(scene, camera);
  }

  /* Paint a single frame at a given progress/mode. Used to draw the
     covered state into an outgoing snapshot for back/forward. */
  function paint(mode: number, progress: number) {
    u.uMode.value = mode;
    u.uProgress.value = progress;
    mount();
    renderer.domElement.style.display = 'block';
    draw();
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
      draw();
      if (t < 1) {
        raf = requestAnimationFrame(step);
      } else {
        opts.done?.();
      }
    };
    raf = requestAnimationFrame(step);
  }

  function still() {
    // The drawing buffer is only readable right after a draw.
    paint(0, 1);
    return renderer.domElement.toDataURL('image/jpeg', 0.9);
  }

  window.addEventListener('resize', resize, { passive: true });
  return { mount, hide, paint, run, still };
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
/* Where the browser cannot draw the tree, its own cross-document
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
      try {
        sessionStorage.setItem(FLAG, stage!.still());
      } catch { /* no room for the picture — the next page starts from plain paper */ }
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

  // Draw the covered frame before dropping the boot panel, so the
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
  // the tree parked over the page: force it off once reveal is due.
  window.setTimeout(() => stage?.hide(), DUR.reveal + 500);
}

/* -------------------------------------------------------- back/forward */
/* The tree is drawn into the outgoing snapshot, so going back looks
   like the wind taking it off the page it came from. */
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
    // travelling between documents. Without this guard the tree mounts
    // and never goes, leaving the whole page hidden behind it.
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
