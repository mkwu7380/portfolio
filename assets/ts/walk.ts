/* The particle Earth and the particle person.
 *
 * Any page can carry one: <div data-walk="home|work|about|contact"> with a
 * .walk-stage > canvas inside. On the home page the scroll position walks the
 * person round the Earth, one stop per .stop section. The other pages show
 * one quiet scene in their page head.
 *
 * Everything is drawn as ink dots whose size stands for shade: black dots on
 * light paper by day, light dots on black at night. The body is a CC0
 * MakeHuman mesh turned into 30,000 dots by tools/bake (human.bin); the land
 * is a 1024x512 bitmap (land.bin). The joint angles are standard gait data.
 */

import type * as Three from 'three';
import { all, calm, clamp, need } from './dom.js';
import { onPinch } from './components/gestures.js';

type Engine = typeof Three;
type Mat = { t: number; win?: number };
type View = [lookX: number, lookY: number, height: number, distance: number];
/** How one page shows the Earth. No `at` means the scroll position decides. */
interface Scene {
  at?: number;
  along?: number;
  stroll?: number;
  night?: boolean;
  view?: (aspect: number, radius: number) => View;
}
interface Parts {
  T: Engine; human: Uint8Array; land: Uint8Array; heads: [number, number, number][];
  root: HTMLElement; stage: HTMLElement; canvas: HTMLCanvasElement; scene: Scene;
}

const base = new URL('../walk/', import.meta.url);
const stamp = new URL(import.meta.url).search;
const asset = (name: string) => new URL(name + stamp, base).href;
const load3 = (name: string) =>
  fetch(asset(name)).then((r) => {
    if (!r.ok) throw new Error(name);
    return r;
  });
const bin = (name: string) =>
  load3(name)
    .then((r) => r.arrayBuffer())
    .then((b) => new Uint8Array(b));

const mix = (a: number, b: number, t: number) => a + (b - a) * t,
  ease = (t: number) => t * t * (3 - 2 * t),
  TAU = Math.PI * 2,
  rad = Math.PI / 180;

// How each page frames the Earth: view(aspect) = [look x, look y, camera height over look, distance]
const beside = (a: number, d: number, x: number) => (a < 1.6 ? 0 : -x * d * a);
const SCENES: Record<string, Scene> = {
  home: {},
  work: { at: 1.5, stroll: 0.3, view: (a, R) => [beside(a, 15, 0.115), R + 1.7, 2, 15] },
  about: { at: 1, view: (a, R) => [beside(a, 11.5, 0.12), R + 2.35, 0.6, 12] },
  contact: { at: 1.5, along: 2, night: true, view: (a, R) => [beside(a, 24, 0.1) + 1.2, R + 2.6, 3, 24] },
};

/** Where the Earth is on the screen right now, in CSS pixels, or null when it is not. */
export let earthOnScreen: () => { x: number; y: number; r: number } | null = () => null;

export async function initWalk() {
  const root = document.querySelector<HTMLElement>('[data-walk]');
  if (!root) return;
  const scene = SCENES[root.dataset.walk!];
  const stage = need(root, '.walk-stage');
  const canvas = need<HTMLCanvasElement>(stage, 'canvas');
  try {
    const [T, human, land, heads] = await Promise.all([
      import('../vendor/three.module.min.js'),
      bin('human.bin'),
      bin('land.bin'),
      load3('heads.json').then((r) => r.json()),
    ]);
    build({ T, human, land, heads, root, stage, canvas, scene });
  } catch {
    // No WebGL, or a file is missing: the stops read as a plain list.
    root.classList.add('is-flat');
    window.dispatchEvent(new Event('scroll')); // the bar drops its see-through look
  }
}

function build({ T, human, land, heads, root, stage, canvas, scene }: Parts) {
  const R = new T.WebGLRenderer({ canvas, antialias: false, alpha: true });
  const secs = all(root, '.stop'),
    txt = secs.map((s) => s.firstElementChild as HTMLElement);
  let dusk = -1;
  // Scroll position in stops: it rests on whole numbers while a stop is being read.
  function where() {
    if (scene.at !== undefined) return scene.at;
    const y = clamp(-root.getBoundingClientRect().top / secs[0].offsetHeight, 0, secs.length - 1),
      i = Math.floor(y);
    return Math.min(secs.length - 1, i + ease(clamp((y - i - 0.42) / 0.58)));
  }
  function words(p: number) {
    // Only once the words have reached their place and the scene is close to it:
    // on the way they would run across the Earth.
    txt.forEach((t, i) => t.classList.toggle('on', Math.abs(p - i) < 0.06 && t.getBoundingClientRect().top < 4));
  }

  const DPR = Math.min(devicePixelRatio, 2);
  R.setPixelRatio(DPR);
  const S = new T.Scene(),
    // The dots take the page's colours: two for the world, one for the person, by day and by night.
    css = getComputedStyle(document.documentElement),
    hue = (name: string) => new T.Color(css.getPropertyValue(name).trim()),
    HUES = ['--dot-top', '--dot-low', '--dot-me'].map((n) => [hue(n), hue(`${n}-night`)]);
  R.setClearColor(0, 0);
  const cam = new T.PerspectiveCamera(28, 1, 1, 300);
  const small = innerWidth < 700;
  // Ink: every dot grows with the shade it stands for, like a stippled drawing. At night the paper is black and the dots are light.
  const U = {
    N: { value: 0 },
    K: { value: 1 },
    DP: { value: DPR },
    ink: { value: HUES[0][0].clone() },
    low: { value: HUES[1][0].clone() },
    high: { value: 1 },
    feet: { value: Array.from({ length: 6 }, () => new T.Vector4(0, 0, 0, 9)) },
    shade: { value: new T.Vector3() },
    born: { value: 0 },
  };
  const LIGHT = 'normalize(vec3(-.55,.62,.6))';
  const VERT = `uniform float N,K,DP,born;varying float vA;
void ink(vec3 w,vec3 n,float tone,float seed,float base){
 vec4 m=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*m;float flat_=step(dot(n,n),.01);
 vec3 v=normalize(cameraPosition-w);float nv=dot(n,v),l=max(dot(n,${LIGHT}),0.);
 float lit=(1.-tone)*(.3+.75*l),rim=pow(1.-clamp(nv,0.,1.),3.);
 float d=mix(clamp(1.02-lit*1.08+rim*.45,0.,1.),clamp(.1+lit*1.05+rim*.3,0.,1.),N);d=mix(d,mix(tone,.75*tone+.1,N),flat_);
 float px=base*mix(.34,1.12,d)*K/-m.z*DP;vA=pow(min(1.,px/(1.25*DP)),.45);gl_PointSize=max(px,1.25*DP);
 if((flat_<.5&&nv<.0)||d<seed*.72)gl_Position=vec4(2.,2.,2.,1.);}`;
  const FRAG = `uniform vec3 ink,low;uniform float high;varying float vA;void main(){float r=length(gl_PointCoord-.5);float w=fwidth(r)*1.1;float a=(1.-smoothstep(.5-w,.5,r))*vA;if(a<.02)discard;gl_FragColor=vec4(mix(low,ink,smoothstep(.1,.8,gl_FragCoord.y/high)),a);
#include <colorspace_fragment>
}`;
  const inkMat = (head: string, main: string, u: Record<string, Three.IUniform> = {}) =>
    new T.ShaderMaterial({
      uniforms: { ...U, ...u },
      vertexShader: head + VERT + main,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
    });
  const MASK = new T.MeshBasicMaterial({
    colorWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 1.5,
    polygonOffsetUnits: 4,
    side: T.DoubleSide,
  });
  const dotsMat = inkMat(
    'attribute float tone,seed;uniform float base;',
    'void main(){ink((modelMatrix*vec4(position,1.)).xyz,length(normal)<.1?vec3(0.):normalize(mat3(modelMatrix)*normal),mix(tone,clamp(1.02-tone,0.,1.),N),seed,base);}',
    { base: { value: 0.062 } },
  );
  // Solid shapes only hide what is behind them; the dots on their surface and edges draw them
  const plain: Mat = { t: 0.04 },
    dark: Mat = { t: 0.95 },
    mid: Mat = { t: 0.5 },
    clay: Mat = { t: 0.05, win: 1 },
    pale: Mat = { t: 0.16 };
  const mesh = (g: Three.BufferGeometry, m: Mat, x: number, y: number, z: number, p: Three.Object3D) => {
    const o = new T.Mesh(g, MASK);
    o.renderOrder = -1;
    o.userData.m = m;
    o.position.set(x, y, z);
    p.add(o);
    return o;
  };
  const box = (w: number, h: number, d: number, m: Mat, x: number, y: number, z: number, p: Three.Object3D) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z, p),
    cyl = (r: number, s: number, h: number, m: Mat, x: number, y: number, z: number, p: Three.Object3D, n = 24) => mesh(new T.CylinderGeometry(r, s, h, n), m, x, y, z, p);
  let seed = 5;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function stipple(root: Three.Object3D, sc: number, q = 1) {
    const list: Three.Mesh[] = [];
    root.traverse((o) => {
      if (o instanceof T.Mesh && o.userData.m && !o.userData.done) list.push(o);
    });
    for (const o of list) {
      o.userData.done = 1;
      const m = o.userData.m as Mat,
        g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry,
        a = g.attributes.position,
        nn = g.attributes.normal,
        P = [],
        Q = [],
        TN = [],
        SD = [],
        s2 = sc * o.scale.x;
      const A = new T.Vector3(),
        B = new T.Vector3(),
        C = new T.Vector3(),
        n = new T.Vector3(),
        e = new T.Vector3(),
        step = (0.0052 / q) * (small ? 1.7 : 1);
      let owe = rnd();
      for (let i = 0; i < a.count; i += 3) {
        A.fromBufferAttribute(a, i);
        B.fromBufferAttribute(a, i + 1);
        C.fromBufferAttribute(a, i + 2);
        owe += ((e.copy(B).sub(A).cross(n.copy(C).sub(A)).length() / 2) * s2 * s2) / step;
        while (owe > 1) {
          owe--;
          let r = rnd(),
            s = rnd();
          if (r + s > 1) {
            r = 1 - r;
            s = 1 - s;
          }
          const t = 1 - r - s,
            x = A.x * t + B.x * r + C.x * s,
            y = A.y * t + B.y * r + C.y * s,
            z = A.z * t + B.z * r + C.z * s,
            nx = nn.getX(i) * t + nn.getX(i + 1) * r + nn.getX(i + 2) * s,
            ny = nn.getY(i) * t + nn.getY(i + 1) * r + nn.getY(i + 2) * s,
            nz = nn.getZ(i) * t + nn.getZ(i + 1) * r + nn.getZ(i + 2) * s;
          const tn = m.t;
          P.push(x, y, z);
          Q.push(nx, ny, nz);
          TN.push(tn);
          SD.push(rnd());
        }
      }
      if (m.win) {
        const { width: w, height: h, depth: d } = (o.geometry as Three.BoxGeometry).parameters;
        for (const [ax, hw, off] of [
          [0, w / 2, d / 2],
          [1, d / 2, w / 2],
        ])
          for (const sg of [-1, 1]) {
            const nu = Math.floor((hw * 2) / 0.95),
              nv = Math.floor((h - 0.8) / 1.25);
            for (let i = 0; i < nu; i++)
              for (let j = 0; j < nv; j++) {
                const u0 = (i - (nu - 1) / 2) * 0.95,
                  v0 = h / 2 - 0.95 - j * 1.25,
                  lit = rnd() < 0.55;
                for (let a1 = -1; a1 <= 1; a1++)
                  for (let b1 = -1.5; b1 <= 1.5; b1++) {
                    const u = u0 + a1 * 0.17,
                      v = v0 + b1 * 0.17;
                    P.push(ax ? sg * off : u, v, ax ? u : sg * off);
                    Q.push(ax ? sg : 0, 0, ax ? 0 : sg);
                    TN.push(lit ? 0.72 : 0.5);
                    SD.push(lit ? 0 : 0.5);
                  }
              }
          }
      }
      const E = new T.EdgesGeometry(o.geometry, 28).attributes.position;
      for (let i = 0; i < E.count; i += 2) {
        A.fromBufferAttribute(E, i);
        B.fromBufferAttribute(E, i + 1);
        const l = Math.max(1, Math.round((A.distanceTo(B) * s2) / 0.055));
        for (let k = 0; k < l; k++) {
          C.copy(A).lerp(B, (k + rnd() * 0.6) / l);
          P.push(C.x, C.y, C.z);
          Q.push(0, 0, 0);
          TN.push(0.8);
          SD.push(rnd());
        }
      }
      const G = new T.BufferGeometry();
      G.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      G.setAttribute('normal', new T.Float32BufferAttribute(Q, 3));
      G.setAttribute('tone', new T.Float32BufferAttribute(TN, 1));
      G.setAttribute('seed', new T.Float32BufferAttribute(SD, 1));
      const d = new T.Points(G, dotsMat);
      d.frustumCulled = false;
      o.add(d);
    }
  }
  // The Earth
  const RAD = 10,
    wheel = new T.Group();
  S.add(wheel);
  const earth = new T.Group();
  wheel.add(earth);
  const at = (la: number, lo: number) =>
    new T.Vector3(
      Math.cos(la * rad) * Math.cos(lo * rad),
      Math.sin(la * rad),
      -Math.cos(la * rad) * Math.sin(lo * rad),
    );
  const LON = at(51.5, -0.1),
    HK = at(22.3, 114.2),
    AX = LON.clone().cross(HK).normalize(),
    FW = AX.clone().cross(LON);
  const toWheel = new T.Matrix4().makeBasis(FW, LON, AX.clone().negate()).transpose();
  {
    const m = land,
      W = 1024,
      H = 512,
      is = (r: number, c: number) => {
        r = clamp(r, 0, H - 1);
        c = (c + W) % W;
        const i = r * W + c;
        return (m[i >> 3] >> (i & 7)) & 1;
      },
      P = [],
      TN = [],
      SD = [],
      n = small ? 95000 : 190000,
      v = new T.Vector3();
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n,
        r = Math.sqrt(1 - y * y),
        a = i * 2.399963 + rnd() * 0.004,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r,
        la = Math.asin(y) / Math.PI + 0.5,
        lo = Math.atan2(-z, x) / TAU + 0.5,
        R0 = Math.floor(la * H),
        C0 = Math.floor(lo * W),
        on = is(R0, C0);
      if (!on && i % 7) continue;
      const w = Math.round(2.2 / Math.max(0.15, r)),
        coast = on && !(is(R0 - 2, C0) && is(R0 + 2, C0) && is(R0, C0 - w) && is(R0, C0 + w));
      v.set(x, y, z).applyMatrix4(toWheel);
      const q = RAD + (on ? 0.03 + rnd() * 0.05 : 0);
      P.push(v.x * q, v.y * q, v.z * q);
      TN.push(on ? (coast ? 1 : 0.6) : 0.12);
      SD.push(on ? rnd() : rnd() * 0.5);
    }
    const G = new T.BufferGeometry();
    G.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    G.setAttribute('tone', new T.Float32BufferAttribute(TN, 1));
    G.setAttribute('seed', new T.Float32BufferAttribute(SD, 1));
    const mat = inkMat(
      'attribute float tone,seed;uniform vec4 feet[6];uniform vec3 shade;uniform float base;',
      `
void main(){vec3 n=normalize(position),p=position;float hop=0.;
 for(int i=0;i<6;i++){float a=feet[i].w,d=distance(position,feet[i].xyz),q=(d-.25-a*3.4)/.34;hop+=exp(-q*q)*exp(-a*2.1)*.3;}
 p+=n*hop*(.35+seed*1.3);
 float b=clamp(born*.62-seed*.45-(1.-n.y)*.12,0.,1.);b=b*b*(3.-2.*b);vec3 far=n*(11.+22.*fract(seed*91.7))+vec3(sin(seed*400.),cos(seed*913.),sin(seed*271.))*9.;p=mix(far,p,b);
 vec3 w=(modelMatrix*vec4(p,1.)).xyz;vec3 s=w-shade;s.x-=.75;float sh=exp(-(s.x*s.x*.9+s.z*s.z*5.+s.y*s.y*.6));
 ink(w,normalize(mat3(modelMatrix)*n),mix(tone,1.,clamp(hop*1.6+sh*.75*(1.-N),0.,1.)),seed*(1.-sh*.7),base);}`,
      { base: { value: small ? 0.105 : 0.08 } },
    );
    const o = new T.Points(G, mat);
    o.frustumCulled = false;
    earth.add(o);
    const k = new T.Mesh(new T.SphereGeometry(RAD * 0.994, 96, 64), MASK);
    k.renderOrder = -1;
    earth.add(k);
    earth.userData.ball = k;
  }
  // The route: a great circle through London and Hong Kong
  const hk = Math.acos(LON.dot(HK)),
    STOP = [0.8 - TAU, -0.05, hk - 0.05, hk - 0.05 + TAU, hk - 0.05 + TAU * 2, hk - 0.05 + TAU * 3];
  const way = (p: number) => {
    if (scene.along) return STOP[scene.along];
    const i = Math.min(4, Math.floor(p));
    return mix(STOP[i], STOP[i + 1], p - i);
  };
  // Things that stand on the Earth: along = angle on the route, off = degrees to the far side
  const stand = (along: number, off: number, scale: number) => {
    const a = new T.Group(),
      b = new T.Group(),
      g = new T.Group();
    a.rotation.z = -along;
    b.rotation.x = -off * rad;
    g.position.y = RAD - 0.05;
    g.scale.setScalar(scale);
    a.add(b);
    b.add(g);
    wheel.add(a);
    return g;
  };
  const moves: ((t: number, p: number) => void)[] = [];
  {
    const g = stand(0.33, 9, 0.33); // York and London
    for (const x of [-7.6, -3.8]) {
      box(2.7, 11, 2.7, clay, x, 5.5, 0, g);
      for (const i of [-1, 1])
        for (const j of [-1, 1]) mesh(new T.ConeGeometry(0.3, 2, 4), plain, x + i * 1.1, 12, j * 1.1, g);
    }
    box(1.7, 7, 2.2, plain, -5.7, 3.5, 0, g);
    mesh(new T.ConeGeometry(1.6, 2.6, 4), plain, -5.7, 8.3, 0, g).rotation.y = Math.PI / 4;
    box(2.6, 12, 2.6, clay, 3.5, 6, 0, g);
    box(3.1, 3.1, 3.1, plain, 3.5, 13.5, 0, g);
    mesh(new T.ConeGeometry(2.2, 5, 4), plain, 3.5, 17.5, 0, g).rotation.y = Math.PI / 4;
    mesh(new T.CircleGeometry(1.25, 40), dark, 3.5, 13.5, 1.57, g);
    for (const [l, v, o] of [
      [0.9, 0.5, 0],
      [0.62, 0.042, 1],
    ]) {
      const p = new T.Group();
      p.position.set(3.5, 13.5, 1.64);
      g.add(p);
      box(0.15, l, 0.04, plain, 0, l / 2 - 0.04, 0, p);
      moves.push((t) => (p.rotation.z = -t * v - o));
    }
  }
  {
    const g = stand(hk + 0.12, 17, 0.3); // Hong Kong skyline, always there
    [
      [-13, 9, 3],
      [-9.5, 14, 3.2],
      [-5.8, 11, 2.8],
      [-2.4, 19, 3.4],
      [1.6, 13, 3],
      [5.2, 16, 3.2],
      [8.8, 10, 3],
      [12.2, 13, 3.2],
    ].forEach(([x, h, w], i) => {
      box(w, h + 3, w, clay, x, h / 2 - 1.5 - Math.abs(x) * 0.12, (i % 2) * 2.6, g);
      box(w * 0.4, 1, w * 0.4, plain, x, h + 0.4 - Math.abs(x) * 0.12, (i % 2) * 2.6, g);
    });
  }
  const acts: [group: Three.Group, stop: number, scale: number][] = []; // one landmark at a time grows out of Hong Kong
  const act = (stop: number, sc: number, al: number) => {
    const g = stand(hk + al, 7, sc);
    acts.push([g, stop, sc]);
    return g;
  };
  {
    const g = act(2, 0.42, 0.15);
    box(7, 2.6, 5, plain, 0, 1.3, 0, g);
    const b = new T.Group();
    b.position.set(0, 5.4, 0);
    g.add(b);
    const q = new T.SphereGeometry(3.3, 64, 40),
      a = q.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i),
        y = a.getY(i),
        z = a.getZ(i),
        n = Math.atan2(z, x),
        r = Math.hypot(x, z) / 3.3,
        k = 1 + 0.07 * Math.cos(n * 6) * r;
      a.setXYZ(i, x * k, y * 0.84 - (y > 0 ? 0.75 * Math.exp(-r * r * 7) : 0), z * k);
    }
    q.computeVertexNormals();
    mesh(q, pale, 0, 0, 0, b);
    for (let i = 0; i < 5; i++) {
      const n = (i * TAU) / 5,
        l = mesh(new T.ConeGeometry(0.42, 2.1, 4), dark, Math.cos(n) * 0.95, 2.3, Math.sin(n) * 0.95, b);
      l.rotation.set(0, -n, -1.75, 'YXZ');
      l.scale.z = 0.35;
    }
    cyl(0.13, 0.2, 1.1, dark, 0, 2.8, 0, b).rotation.z = 0.25;
    moves.push((t) => (b.rotation.y = t * 0.35));
  }
  {
    const g = act(3, 0.4, 0.3);
    box(12, 1.4, 6, plain, 0, 0.3, 0.6, g);
    for (let i = 0; i < 6; i++) cyl(0.42, 0.48, 7, plain, -5 + i * 2, 4.5, 2.6, g);
    box(12, 1.3, 6.4, plain, 0, 8.6, 0.4, g);
    const f = mesh(new T.CylinderGeometry(6.6, 6.6, 6.2, 3), plain, 0, 10.2, 0.4, g);
    f.rotation.set(Math.PI / 2, Math.PI, 0);
    f.scale.set(1, 1, 0.34);
    box(11, 7, 1, dark, 0, 4.5, -0.6, g);
    const v = new T.Group();
    v.position.set(0, 4.4, 0.2);
    g.add(v);
    for (const [r, h, m] of [
      [2.5, 0.6, mid],
      [1.9, 0.75, plain],
    ] as [number, number, Mat][])
      cyl(r, r, h, m, 0, 0, 0, v, 48).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) box(0.22, 3.1, 0.22, dark, 0, 0, 0.6, v).rotation.z = (i * Math.PI) / 3;
    moves.push((t, p) => (v.rotation.z = ease(clamp(1 - Math.abs(p - 3) * 2.5)) * Math.PI * 1.5));
  }
  {
    const g = act(4, 0.42, 0.24);
    for (let i = 0; i < 4; i++) {
      const x = -6 + i * 4;
      box(1, 3.4, 4.4, plain, x, 0.8, 0, g);
      box(0.7, 0.12, 1.2, dark, x, 2.56, 1.1, g);
      if (i < 3)
        for (const s of [-1, 1]) {
          const f = box(1.35, 1.5, 0.14, mid, 0, 0, 0, g);
          moves.push((t) => f.position.set(x + 2 + s * (0.72 + (0.5 + 0.5 * Math.sin(t * 1.5 + i)) * 1.1), 1.35, 0));
        }
    }
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 400;
    const k = c.getContext('2d')!,
      tx = new T.CanvasTexture(c);
    tx.colorSpace = T.SRGBColorSpace;
    const draw = () => {
      k.fillStyle = '#000';
      k.fillRect(0, 0, 640, 400);
      k.fillStyle = '#fff';
      k.font = '800 170px "Sofia Sans Extra Condensed",Impact,sans-serif';
      k.fillText('MK', 44, 180);
      k.font = '600 50px "Sofia Sans",Helvetica';
      k.fillText('Tap to pay', 46, 340);
      tx.needsUpdate = true;
    };
    draw();
    document.fonts.ready.then(draw);
    const d = mesh(new T.BoxGeometry(5.6, 3.5, 0.12), dark, 0, 0, 0, g);
    const face = new T.Mesh(new T.PlaneGeometry(5.6, 3.5), new T.MeshBasicMaterial({ map: tx, toneMapped: false }));
    face.position.z = 0.1;
    d.add(face);
    moves.push((t) => {
      const u = 0.5 + 0.5 * Math.sin(t * 1.5);
      d.position.set(2, 5 + u * 1.4, 2.4);
      d.rotation.set(-0.3 - (1 - u) * 0.5, -0.2, 0.08);
    });
  }
  const load = new T.TextureLoader(),
    pic = (u: string) => {
      const t = load.load(u);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    };
  {
    const g = act(5, 0.4, 0.36);
    const slab = (w: number, h: number, r: number, d?: number) => {
      const s = new T.Shape(),
        x = -w / 2,
        y = -h / 2;
      s.moveTo(x + r, y);
      s.lineTo(x + w - r, y);
      s.quadraticCurveTo(x + w, y, x + w, y + r);
      s.lineTo(x + w, y + h - r);
      s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      s.lineTo(x + r, y + h);
      s.quadraticCurveTo(x, y + h, x, y + h - r);
      s.lineTo(x, y + r);
      s.quadraticCurveTo(x, y, x + r, y);
      if (d) return new T.ExtrudeGeometry(s, { depth: d, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 3 });
      const q = new T.ShapeGeometry(s, 16),
        a = q.attributes.position,
        v = q.attributes.uv;
      for (let i = 0; i < a.count; i++) v.setXY(i, (a.getX(i) - x) / w, (a.getY(i) - y) / h);
      return q;
    };
    ([
      [asset('stepflow.jpg'), -4.2, 0.12],
      [asset('tripflow.jpg'), 4.2, -0.12],
    ] as [string, number, number][]).forEach(([u, x, r], i) => {
      const p = new T.Group();
      p.position.set(x, 7, 0);
      g.add(p);
      mesh(slab(7, 15, 0.95, 0.7), dark, 0, 0, 0, p);
      const f = new T.Mesh(slab(6.55, 14.2, 0.75), new T.MeshBasicMaterial({ map: pic(u), toneMapped: false }));
      f.position.z = 0.8;
      p.add(f);
      moves.push((t, q) => (p.rotation.y = r + (1 - ease(clamp((q - 4.6) / 0.4))) * Math.PI * (i ? -1 : 1)));
    });
  }

  wheel.updateMatrixWorld(true);
  wheel.children.forEach((c) => {
    const g = c.children[0]?.children[0];
    if (g && c !== earth) stipple(g, g.scale.x);
  });
  // The person: a real body in loose clothes, 30,000 dots on 21 bones
  const HEAD = heads.map((h) => new T.Vector3(...h)),
    HS = 2.6,
    man = new T.Group();
  man.scale.setScalar(HS);
  S.add(man);
  const bones = HEAD.map(() => new T.Matrix4());
  const raw = human,
    HN = raw.length / 16;
  const HG = new T.BufferGeometry();
  {
    const dv = new DataView(raw.buffer),
      P = new Float32Array(HN * 3),
      Q = new Float32Array(HN * 3),
      J = new Float32Array(HN * 3),
      WT = new Float32Array(HN * 2),
      RG = new Float32Array(HN * 2);
    for (let i = 0; i < HN; i++) {
      const o = i * 16;
      for (let c = 0; c < 3; c++) {
        P[i * 3 + c] = dv.getInt16(o + c * 2, true) / 16000;
        Q[i * 3 + c] = dv.getInt8(o + 6 + c) / 127;
        J[i * 3 + c] = raw[o + 9 + c];
      }
      WT[i * 2] = raw[o + 12] / 255;
      WT[i * 2 + 1] = raw[o + 13] / 255;
      RG[i * 2] = raw[o + 14];
      RG[i * 2 + 1] = raw[o + 15] / 255;
    }
    HG.setAttribute('position', new T.BufferAttribute(P, 3));
    HG.setAttribute('normal', new T.BufferAttribute(Q, 3));
    HG.setAttribute('bone', new T.BufferAttribute(J, 3));
    HG.setAttribute('wt', new T.BufferAttribute(WT, 2));
    HG.setAttribute('reg', new T.BufferAttribute(RG, 2));
  }
  const HU = { B: { value: bones }, wind: { value: 0 }, tm: { value: 0 }, rise: { value: 0 } };
  const SKIN = `attribute vec3 bone;attribute vec2 wt,reg;uniform mat4 B[21];uniform float wind,tm,rise;
void body(out vec3 w,out vec3 n){mat4 m=B[int(bone.x+.5)]*wt.x+B[int(bone.y+.5)]*wt.y+B[int(bone.z+.5)]*max(0.,1.-wt.x-wt.y);
 vec3 p=(m*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*(mat3(m)*normal));
 float s=reg.y,r=clamp(rise*2.1-position.y*.42-s*.25,0.,1.);r=r*r*(3.-2.*r);w=(modelMatrix*vec4(p,1.)).xyz;
 vec3 base=(modelMatrix*vec4(p.x*4.*(s-.3),.02,p.z*4.+sin(s*300.)*.9,1.)).xyz;w=mix(base,w,r);
 float loose=smoothstep(.9,1.,s)*abs(wind);float a=fract(tm*.9+s*37.);w+=vec3(-sign(wind)*a*2.1,sin(a*5.+s*90.)*.22+a*.12,cos(s*170.+a*3.)*.2)*loose;}`;
  const me = { value: HUES[2][0].clone() };
  const skinMat = inkMat(
    SKIN,
    `void main(){vec3 w,n;body(w,n);float g=reg.x,t=g<1.5?.2:g<2.5?.93:g<3.5?.07:g<4.5?.74:g<5.5?.93:g<6.5?1.:.5;ink(w,n,t*mix(1.,.42,N)-.5*N,fract(reg.y*7.31)*(g>5.5?.3:1.)*mix(1.,.6,N),(g<1.5?(position.y>1.36?mix(.5,.8,N):.66):g<2.5?.72:g<5.5?1.:.42)*${(0.0135 * 2.6 * (small ? 1.15 : 1)).toFixed(4)});if(rise<.02)gl_Position=vec4(2.,2.,2.,1.);}`,
    { ...HU, ink: me, low: me },
  );
  const veil = new T.ShaderMaterial({
    uniforms: { ...U, ...HU },
    vertexShader:
      'uniform float K,DP;' +
      SKIN +
      'void main(){vec3 w,n;body(w,n);vec4 m=viewMatrix*vec4(w-n*.03,1.);m.z-=.03;gl_Position=projectionMatrix*m;gl_PointSize=(reg.y>.9?0.:.085)*K/-m.z*DP;if(reg.y>.9||rise<.9)gl_Position=vec4(2.,2.,2.,1.);}',
    fragmentShader: 'void main(){if(length(gl_PointCoord-.5)>.5)discard;gl_FragColor=vec4(0.);}',
    colorWrite: false,
  });
  for (const [m, o] of [
    [veil, -1],
    [skinMat, 1],
  ] as [Three.ShaderMaterial, number][]) {
    const q = new T.Points(HG, m);
    q.frustumCulled = false;
    q.renderOrder = o;
    man.add(q);
  }
  // Joint angles over one stride, in degrees, every 5% from heel strike: normal walking and running
  const curve = (a: number[]) => (x: number) => {
    x = (((x % 1) + 1) % 1) * 20;
    const i = Math.floor(x),
      f = x - i,
      g = (k: number) => a[(i + k + 20) % 20],
      p0 = g(-1),
      p1 = g(0),
      p2 = g(1),
      p3 = g(2);
    return p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)));
  };
  const WALK = {
    hip: curve([30, 28, 25, 21, 16, 11, 6, 1, -4, -8, -10, -9, -4, 5, 15, 23, 28, 31, 32, 31]),
    knee: curve([5, 11, 16, 18, 17, 14, 11, 8, 6, 7, 11, 20, 35, 51, 60, 59, 49, 33, 17, 6]),
    ank: curve([0, -5, -4, 0, 3, 5, 7, 8, 10, 10, 6, -4, -15, -16, -10, -4, 0, 1, 1, 1]),
    toe: curve([8, 2, 0, 0, 0, 0, 0, 2, 8, 17, 26, 30, 20, 6, 0, 0, 2, 5, 8, 10]),
  };
  const RUN = {
    hip: curve([38, 37, 32, 25, 16, 7, -1, -7, -9, -6, 3, 16, 30, 42, 50, 53, 52, 49, 45, 41]),
    knee: curve([15, 28, 38, 42, 40, 33, 25, 19, 18, 25, 42, 63, 84, 97, 99, 90, 71, 47, 26, 14]),
    ank: curve([5, 8, 15, 22, 24, 19, 8, -8, -21, -23, -17, -10, -4, 0, 3, 5, 6, 6, 5, 5]),
    toe: curve([5, 0, 0, 0, 4, 12, 22, 28, 18, 6, 0, 0, 0, 0, 0, 0, 0, 2, 4, 6]),
  };
  const X = new T.Vector3(1, 0, 0),
    Y = new T.Vector3(0, 1, 0),
    Z = new T.Vector3(0, 0, 1),
    qx = (a: number) => new T.Quaternion().setFromAxisAngle(X, a),
    qy = (a: number) => new T.Quaternion().setFromAxisAngle(Y, a),
    qz = (a: number) => new T.Quaternion().setFromAxisAngle(Z, a);
  const dir = (a: number, b: number) => HEAD[b].clone().sub(HEAD[a]).normalize(),
    fix = (a: number, b: number, x: number, y: number, z: number) => new T.Quaternion().setFromUnitVectors(dir(a, b), new T.Vector3(x, y, z).normalize());
  const FIX = [1, -1].map((s, i) => {
    const L = 13 + i * 4,
      A = 6 + i * 4;
    return {
      thigh: (k: number) => fix(L, L + 1, s * mix(0.02, -0.045, k), -1, 0.03),
      shin: (k: number) => fix(L + 1, L + 2, s * mix(0.03, -0.005, k), -1, -0.05),
      arm: (k: number) => fix(A, A + 1, s * mix(0.17, 0.13, k), -1, -0.02),
      fore: (k: number) => fix(A + 1, A + 2, s * mix(0.06, -0.05, k), -1, 0.02),
    };
  });
  const qs = HEAD.map(() => new T.Quaternion()),
    ps = HEAD.map(() => new T.Vector3()),
    tmp = new T.Vector3(),
    one = new T.Vector3(1, 1, 1);
  const link = (i: number, par: number, q: Three.Quaternion) => {
    qs[i].copy(q);
    ps[i].copy(HEAD[i]).sub(HEAD[par]).applyQuaternion(qs[par]).add(ps[par]);
  };
  // ph = place in the stride, k = 0 standing to 1 moving, run = 0 walk to 1 run
  function pose(ph: number, k: number, run: number, t: number) {
    const c = TAU * ph,
      br = Math.sin(t * 1.5) * (1 - k),
      lean = k * mix(0.03, 0.17, run),
      tw = k * mix(0.075, 0.13, run) * Math.cos(c);
    // the left leg leads at ph = 0, so its side of the pelvis is forward then
    const P = qy(-tw)
      .multiply(qz(k * 0.05 * Math.sin(c + 0.35) + (1 - k) * 0.035))
      .multiply(qx(lean * 0.45));
    const Cq = qy(tw * 1.25 + (1 - k) * -0.03)
      .multiply(qz(-k * 0.025 * Math.sin(c + 0.35) - (1 - k) * 0.03))
      .multiply(qx(lean + br * 0.008));
    qs[0].copy(P);
    ps[0].set(0, HEAD[0].y, HEAD[0].z);
    link(1, 0, P.clone().slerp(Cq, 0.45));
    link(2, 1, Cq);
    link(3, 2, Cq.clone().slerp(qx(lean * 0.3), 0.5));
    link(4, 3, qy((1 - k) * (0.1 * Math.sin(t * 0.37) + 0.06)).multiply(qx(lean * 0.2 + 0.02 + br * 0.012)));
    for (const i of [0, 1]) {
      const s = i ? -1 : 1,
        L = 13 + i * 4,
        A = 5 + i * 4,
        h = ph + i * 0.5,
        g = (n: keyof typeof WALK) => mix(WALK[n](h), RUN[n](h), run) * rad * k;
      const hip = g('hip') - (1 - k) * 0.01 + (i ? 0 : (1 - k) * 0.05),
        kn = g('knee') + (1 - k) * (i ? 0.03 : 0.14),
        an = g('ank') + (1 - k) * (i ? 0.02 : 0.09),
        toe = g('toe');
      link(L, 0, P.clone().multiply(qx(-hip)).multiply(FIX[i].thigh(k)));
      link(L + 1, L, qx(-(hip - kn)).multiply(FIX[i].shin(k)));
      link(L + 2, L + 1, qy(s * mix(0.2, 0.0, k)).multiply(qx(-(hip - kn + an))));
      link(L + 3, L + 2, qs[L + 2].clone().multiply(qx(-toe)));
      // each arm swings with the opposite leg
      const sw = k * (mix(-0.32, -0.62, run) * Math.cos(c + (i ? Math.PI : 0) - 0.25) - mix(0.06, 0.1, run)),
        el = mix(0.2, mix(0.38, 1.8, run) - mix(0.2, 0.22, run) * Math.cos(c + (i ? Math.PI : 0) - 0.25), k);
      link(A, 2, Cq.clone().multiply(qz(s * br * 0.01)));
      link(A + 1, A, Cq.clone().multiply(qx(-sw)).multiply(FIX[i].arm(k)));
      const fq = Cq.clone()
          .multiply(qy(-s * k * mix(0.12, 0.42, run)))
          .multiply(qx(-sw - el))
          .multiply(FIX[i].fore(k)),
        d = dir(A + 2, A + 3);
      link(A + 2, A + 1, fq.clone().multiply(new T.Quaternion().setFromAxisAngle(d, s * 0.6)));
      link(A + 3, A + 2, fq.multiply(new T.Quaternion().setFromAxisAngle(d, s * 1.35)));
    }
    // put the lower foot on the ground
    let low = 9;
    for (const L of [13, 17])
      for (const [b, z] of [
        [L + 2, -0.035],
        [L + 2, 0.13],
        [L + 3, 0.205],
      ]) {
        tmp
          .set(HEAD[L + 2].x, 0.0, z)
          .sub(HEAD[b])
          .applyQuaternion(qs[b])
          .add(ps[b]);
        low = Math.min(low, tmp.y);
      }
    const up = -low + k * run * 0.075 * Math.pow(Math.max(0, Math.sin(c * 2 - 1.1)), 1.5);
    for (let i = 0; i < 21; i++) {
      ps[i].y += up;
      tmp.copy(HEAD[i]).negate().applyQuaternion(qs[i]).add(ps[i]);
      bones[i].compose(tmp, qs[i], one);
    }
  }
  const steps = U.feet.value;
  let sn = 0;
  const inv = new T.Matrix4();
  function strike(x: number) {
    const f = steps[sn++ % 6];
    tmp.set(x, Math.sqrt(RAD * RAD - x * x), 0).applyMatrix4(inv.copy(wheel.matrixWorld).invert());
    f.set(tmp.x, tmp.y, tmp.z, 0);
  }
  // Camera: [look x, look y, camera height over look, distance]
  let W = 1,
    H = 1,
    tall = false,
    ends: number[] = [];
  function size() {
    W = stage.clientWidth || 1;
    H = stage.clientHeight || 1;
    R.setSize(W, H, false);
    cam.aspect = W / H;
    tall = W / H < 0.85;
    cam.updateProjectionMatrix();
    ends = txt.map((x) => x.lastElementChild!.getBoundingClientRect().bottom - x.getBoundingClientRect().top);
  }
  // On an upright phone the words sit above the scene. However long they are, the
  // scene keeps below them: smaller first, then further down. On a phone on its
  // side it keeps below the bar.
  const TOP = 6.4; // the tallest thing beside the person, above the ground
  const yOf = (y: number) => (1 - tmp.set(0, y, 0).project(cam).y) * 0.5 * H;
  function below(end: number) {
    cam.clearViewOffset();
    cam.updateMatrixWorld();
    const top = yOf(RAD + TOP), tallness = yOf(RAD) - top, want = end + 12;
    const s = Math.min(1, Math.max(0.35, ((H - want) * 0.66) / tallness));
    // Smaller about the middle, with the top edge at the words' end or lower.
    const y = Math.min(H / 2 - H / 2 / s, top - want / s);
    if (s < 1 || y < 0) cam.setViewOffset(W, H, W / 2 - W / 2 / s, y, W / s, H / s);
    return s;
  }
  new ResizeObserver(size).observe(stage);
  size();
  document.fonts.ready.then(size);
  if (secs.length) {
    // A new window size changes the height of every stop: stay at the same one.
    const place = () => -root.getBoundingClientRect().top / secs[0].offsetHeight;
    let at = place(), wide = innerWidth;
    addEventListener('scroll', () => { if (innerWidth === wide) at = place(); }, { passive: true });
    addEventListener('resize', () => {
      if (innerWidth === wide) return;
      wide = innerWidth;
      if (at > 0 && at < secs.length) scrollTo({ top: root.offsetTop + at * secs[0].offsetHeight, behavior: 'instant' });
    });
    // Tab can reach the links of a stop that is not showing yet: walk there.
    root.addEventListener('focusin', (e) => {
      const i = secs.findIndex((s) => s.contains(e.target as Node));
      if (i >= 0 && !txt[i].classList.contains('on')) scrollTo({ top: root.offsetTop + (i + 0.1) * secs[0].offsetHeight, behavior: 'instant' });
    });
  }
  let first = 1,
    end = 0;
  const views = () => {
    const a = W / H;
    return tall
      ? {
          near: [2.3 + 0.8 * end, 14.2 + 0.5 * end, 3, Math.max(30, (16 + 3 * end) / a)],
          far: [0, mix(7, 10, first), 6, Math.max(50, 45 / a)],
        }
      : {
          near: [Math.min(-1.2, -1.9 * a + 0.2) + 1.1 * end, RAD + 2.5, 4, 26 + 1.5 * end],
          far: [-mix(5.5, 6.6, first) * a, mix(1.6, 4.1, first), 12, mix(56, 51, first)],
        };
  };
  // Dragging the Earth walks the figure; letting go finishes the lap
  let extra = 0,
    ev = 0,
    goal = 0,
    held: number | null = null;
  // Two fingers, or a pinch on a trackpad, bring the Earth closer. It springs back
  // when the page moves on, so the words always have their place again.
  let zoom = 1,
    zoomTo = 1;
  onPinch(canvas, {
    start: () => (held = null),
    zoom: (by) => {
      zoomTo = clamp(zoomTo * by, 0.8, 2.6);
      root.classList.toggle('is-zoomed', zoomTo > 1.15);
    },
  });
  const settle = () => {
    zoomTo = 1;
    root.classList.remove('is-zoomed');
  };
  addEventListener('scroll', settle, { passive: true });
  canvas.addEventListener('dblclick', settle);
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    held = e.clientX;
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('held');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (held === null || !e.isPrimary) return;
    const d = ((held - e.clientX) / Math.min(W, H)) * 1.6;
    held = e.clientX;
    extra += d;
    ev = mix(ev, d * 60, 0.4);
  });
  const drop = () => {
    goal = Math.round((extra + ev * 0.6) / TAU) * TAU;
    held = null;
    canvas.classList.remove('held');
  };
  canvas.addEventListener('pointerup', drop);
  canvas.addEventListener('pointercancel', drop);

  const gait = root.querySelector('.walk-gait');
  let shown = '',
    tick = 0;
  let p = where(),
    last = performance.now(),
    t = 0,
    born = calm ? 9 : 0,
    ang = way(p),
    v = 0,
    ph = 0.1,
    k = 0,
    cad = 0,
    foot = 0;
  const look = new T.Vector3();
  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!calm) t += dt;
    born += dt;
    const to = where();
    p = calm ? to : p + (to - p) * (1 - Math.exp(-dt * 4.2));
    if (Math.abs(to - p) < 0.0004) p = to;
    words(p);
    if (scene.stroll && !calm && held === null) {
      extra += scene.stroll * dt;
      goal = extra;
    } else if (held === null) {
      const a = (goal - extra) * 9 - ev * 5.5;
      ev += a * dt;
      extra += ev * dt;
      if (Math.abs(goal - extra) < 0.002 && Math.abs(ev) < 0.01) {
        extra = goal;
        ev = 0;
      }
    }
    const was = ang;
    ang = way(p) + extra;
    const sp = ((ang - was) * RAD) / Math.max(dt, 0.001);
    v += (sp - v) * (1 - Math.exp(-dt * 9));
    if (Math.abs(v) < 0.02) v = 0;
    wheel.rotation.z = ang;
    wheel.updateMatrixWorld();
    // Gait: step rate rises with speed up to a run
    const s = Math.abs(v);
    let run = calm ? 0 : ease(clamp((s - 4.5) / 8)),
      want = calm ? 0 : clamp(s / 0.6);
    k += (want - k) * (1 - Math.exp(-dt * 6));
    const rate = Math.sign(v) * Math.min(s / mix(2.9, 5, run), 1.42);
    ph += rate * dt;
    cad += (Math.abs(rate) * 120 - cad) * (1 - Math.exp(-dt * 5));
    let yaw = Math.PI / 2 - mix(0.95, 0.22, ease(k));
    man.position.y = RAD + 0.05;
    man.rotation.y = yaw;
    pose(ph, ease(k), run, calm ? 0 : t);
    HU.wind.value = clamp(v / 12, -1, 1) * k;
    HU.tm.value = t;
    HU.rise.value = clamp((born - 1.3) / 1.5);
    U.born.value = born;
    earth.userData.ball.visible = born > 1.4;
    U.shade.value.set(0, RAD, 0);
    steps.forEach((f) => (f.w += dt));
    const f = Math.floor(ph * 2);
    if (f !== foot) {
      foot = f;
      if (k > 0.4) strike(0.3);
    }
    moves.forEach((m) => m(t, p));
    acts.forEach(([o, i, sc]) => {
      const e = ease(clamp(2.2 - Math.abs(p - i) * 4.4));
      o.visible = e > 0.01;
      o.scale.set(sc, sc * Math.max(0.01, e), sc);
    });
    wheel.children.forEach((c) => {
      if (c !== earth) c.visible = born > 1.9;
    });
    const n = scene.night ? 1 : ease(clamp((p - 4.3) / 0.5));
    U.N.value = n;
    [U.ink, U.low, me].forEach((u, i) => u.value.copy(HUES[i][0]).lerp(HUES[i][1], n));
    if (n !== dusk) {
      dusk = n;
      const st = document.documentElement.style;
      st.setProperty('--night', String(n));
      st.setProperty('--walk-ink', n > 0.5 ? 'var(--ink-night)' : 'var(--ink)');
    }
    if (gait && (tick += dt) > 0.12) {
      tick = 0;
      const w = k < 0.25 || cad < 40 ? 'Standing' : `${Math.round(cad)} steps a minute`;
      if (w !== shown) gait.textContent = shown = w;
      gait.classList.toggle('on', born > 2.4);
    }
    // Close at each stop, far enough to see the whole Earth in between
    first = 1 - clamp(p);
    end = ease(clamp(p - 4));
    const V = scene.view ? null : views(),
      i = Math.min(4, Math.floor(p)),
      q = p - i,
      z = calm ? (p < 0.5 ? 1 : 0) : i === 0 ? 1 - ease(q) : Math.sin(Math.PI * q) * (i === 1 ? 0.75 : 1),
      e = Math.max(z, ease(clamp(Math.abs(extra - goal) * 0.8)));
    const o = V ? V.near.map((a, j) => mix(a, V.far[j], e)) : scene.view!(W / H, RAD);
    look.set(o[0], o[1], 0);
    cam.position.set(o[0] + (tall ? 0 : 1.5), o[1] + o[2], o[3]);
    cam.lookAt(look);
    cam.zoom = 1;
    cam.updateProjectionMatrix();
    const fit = tall && ends.length ? below(mix(ends[i], ends[i + 1], ease(q))) : H < 560 && ends.length ? below(56) : (cam.view && cam.clearViewOffset(), 1);
    zoom = calm ? zoomTo : zoom + (zoomTo - zoom) * (1 - Math.exp(-dt * 10));
    cam.zoom = zoom;
    cam.updateProjectionMatrix();
    U.high.value = canvas.height;
    U.K.value = (zoom * fit * H) / (2 * Math.tan((cam.fov * rad) / 2));
    R.render(S, cam);
  }
  new IntersectionObserver(([e]) => {
    last = performance.now();
    // Nothing moved while the scene was off screen, so start where the page is now.
    p = where();
    ang = way(p) + extra;
    v = 0;
    R.setAnimationLoop(e.isIntersecting ? frame : null);
  }).observe(stage);
  root.classList.add('is-live');
  earthOnScreen = () => {
    const box = canvas.getBoundingClientRect();
    if (box.bottom < 80 || box.top > innerHeight - 80) return null;
    const spot = (v: Three.Vector3) => {
      v.project(cam);
      return { x: box.left + ((v.x + 1) / 2) * box.width, y: box.top + ((1 - v.y) / 2) * box.height };
    };
    const c = spot(new T.Vector3()), side = spot(new T.Vector3(RAD, 0, 0).applyQuaternion(cam.quaternion));
    return { ...c, r: Math.hypot(side.x - c.x, side.y - c.y) };
  };
}
