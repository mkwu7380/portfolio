/**
 * Hero scene — a procedural gait rig.
 *
 * Why a gait rig: StepFlow (my main iOS app) analyses walking quality from
 * HealthKit / Core Motion data, so the hero visual is the thing the app
 * actually measures — stride timing, heel strike, ground contact.
 *
 * Interaction
 *   drag            orbit the camera
 *   scroll          change walk cycle rate (cadence readout updates live)
 *   click the rig   toggle the analysis overlay (joint vectors + force markers)
 *
 * No build step: three.js is vendored locally at ../vendor/three.module.min.js
 */

import * as THREE from '../vendor/three.module.min.js';

const INK      = 0x16150f;
const INK_SOFT = 0x6f6b5e;
const ACCENT   = 0xb4431f;
const PAPER    = 0xf7f5f0;

const DEG = Math.PI / 180;

/* ------------------------------------------------------------------ *
 * Walk cycle — analytic, so cadence/stride readouts are derived from
 * the same numbers that drive the rig rather than being decorative.
 * ------------------------------------------------------------------ */
const RIG = {
  hip: 0.95,          // pelvis height (m)
  thigh: 0.44,
  shin: 0.43,
  foot: 0.19,
  spine: 0.52,
  neck: 0.12,
  upperArm: 0.30,
  foreArm: 0.28,
  shoulderW: 0.145,
  hipW: 0.11,
};

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

/**
 * Build a joint hierarchy. Each group pivots at its joint, with the limb
 * mesh hanging below it, so rotating the group rotates the whole segment.
 */
function buildLimb(parent, length, radius, material) {
  const pivot = new THREE.Group();
  parent.add(pivot);

  const geo = new THREE.CapsuleGeometry(radius, length - radius * 2, 4, 12);
  geo.translate(0, -length / 2, 0);
  const mesh = new THREE.Mesh(geo, material);
  pivot.add(mesh);

  return { pivot, mesh, length };
}

function buildHead(parent, material) {
  const pivot = new THREE.Group();
  parent.add(pivot);
  const geo = new THREE.SphereGeometry(0.105, 20, 16);
  geo.translate(0, 0.085, 0);
  const mesh = new THREE.Mesh(geo, material);
  pivot.add(mesh);
  return { pivot, mesh };
}

export function createGaitScene(container, opts = {}) {
  const onTelemetry = opts.onTelemetry || (() => {});
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- renderer ---------------- */
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (err) {
    return null; // no WebGL — caller falls back to a static layout
  }

  const width = container.clientWidth || 520;
  const height = container.clientHeight || 520;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute('aria-label', 'Animated 3D walking figure used to illustrate gait analysis');
  renderer.domElement.setAttribute('role', 'img');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(PAPER, 7, 15);

  const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 100);

  /* ---------------- lights ---------------- */
  scene.add(new THREE.AmbientLight(0xffffff, 1.55));
  const key = new THREE.DirectionalLight(0xffffff, 1.5);
  key.position.set(3, 6, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xb4431f, 0.35);
  rim.position.set(-4, 2, -3);
  scene.add(rim);

  /* ---------------- materials ---------------- */
  const matInk = new THREE.MeshStandardMaterial({
    color: 0x565144, roughness: 0.62, metalness: 0.04, flatShading: true,
  });
  const matSoft = new THREE.MeshStandardMaterial({
    color: 0x7d7666, roughness: 0.72, metalness: 0.02, flatShading: true,
  });
  const matAccent = new THREE.MeshStandardMaterial({
    color: ACCENT, roughness: 0.5, metalness: 0.05, flatShading: true,
  });

  /* ---------------- ground ----------------
     Only a faint grid — a solid plane read as a grey box behind the figure
     and fought the paper background. */
  const grid = new THREE.Group();
  const gridMat = new THREE.LineBasicMaterial({ color: 0xc9c3b4, transparent: true, opacity: 0.85 });
  const cell = 0.5;
  // Extends well past the fog's far plane, so the grid dissolves into the
  // paper background instead of stopping on a visible rectangle edge.
  const half = 44;
  const pts = [];
  for (let i = -half; i <= half; i++) {
    pts.push(-half * cell, 0, i * cell, half * cell, 0, i * cell);
    pts.push(i * cell, 0, -half * cell, i * cell, 0, half * cell);
  }
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const gridLines = new THREE.LineSegments(gridGeo, gridMat);
  grid.add(gridLines);
  scene.add(grid);

  /* ---------------- the rig ---------------- */
  const walker = new THREE.Group();
  scene.add(walker);

  const pelvis = new THREE.Group();
  pelvis.position.y = RIG.hip;
  walker.add(pelvis);

  // torso
  const torsoGeo = new THREE.CapsuleGeometry(0.115, RIG.spine - 0.16, 4, 12);
  torsoGeo.translate(0, RIG.spine / 2, 0);
  const torso = new THREE.Mesh(torsoGeo, matInk);
  pelvis.add(torso);

  // pelvis block
  const pelvisGeo = new THREE.BoxGeometry(RIG.hipW * 2.4, 0.16, 0.15);
  const pelvisMesh = new THREE.Mesh(pelvisGeo, matInk);
  pelvis.add(pelvisMesh);

  // head + neck
  const neckPivot = new THREE.Group();
  neckPivot.position.y = RIG.spine;
  pelvis.add(neckPivot);

  // Neck column bridging the torso and the skull — without it the head
  // reads as a ball floating above the shoulders.
  const neckGeo = new THREE.CylinderGeometry(0.048, 0.062, RIG.neck + 0.04, 10);
  neckGeo.translate(0, (RIG.neck + 0.04) / 2 - 0.02, 0);
  const neckMesh = new THREE.Mesh(neckGeo, matInk);
  neckPivot.add(neckMesh);

  const head = buildHead(neckPivot, matInk);
  head.pivot.position.y = RIG.neck;
  // slightly egg-shaped so it reads as a skull rather than a ball
  head.mesh.scale.set(0.94, 1.08, 0.98);

  const legs = [];
  for (const side of [-1, 1]) {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * RIG.hipW, -0.04, 0);
    pelvis.add(hipPivot);

    const thigh = buildLimb(hipPivot, RIG.thigh, 0.062, matSoft);
    const kneePivot = new THREE.Group();
    kneePivot.position.y = -RIG.thigh;
    thigh.pivot.add(kneePivot);

    const shin = buildLimb(kneePivot, RIG.shin, 0.05, matSoft);
    const anklePivot = new THREE.Group();
    anklePivot.position.y = -RIG.shin;
    shin.pivot.add(anklePivot);

    // foot
    const footGeo = new THREE.BoxGeometry(0.085, 0.055, RIG.foot);
    footGeo.translate(0, -0.03, RIG.foot * 0.28);
    const footMesh = new THREE.Mesh(footGeo, matInk);
    anklePivot.add(footMesh);

    // knee joint marker
    const kneeDot = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), matInk);
    kneePivot.add(kneeDot);

    legs.push({ side, hipPivot, thigh, kneePivot, shin, anklePivot, footMesh, kneeDot });
  }

  const arms = [];
  for (const side of [-1, 1]) {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * RIG.shoulderW, RIG.spine - 0.11, 0);
    // lean the arms slightly inward so they read as attached to the torso
    shoulderPivot.rotation.z = -side * 0.09;
    pelvis.add(shoulderPivot);

    // deltoid cap: closes the gap between the torso and the upper arm
    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), matSoft);
    deltoid.scale.set(1, 0.9, 1);
    shoulderPivot.add(deltoid);

    const upper = buildLimb(shoulderPivot, RIG.upperArm, 0.045, matSoft);
    const elbowPivot = new THREE.Group();
    elbowPivot.position.y = -RIG.upperArm;
    upper.pivot.add(elbowPivot);

    const fore = buildLimb(elbowPivot, RIG.foreArm, 0.038, matSoft);

    arms.push({ side, shoulderPivot, upper, elbowPivot, fore });
  }

  /* ---------------- contact shadow ----------------
     A soft radial falloff, so the figure sits on the grid instead of
     standing on a hard-edged grey disc. */
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 128;
  const sctx = shadowCanvas.getContext('2d');
  const grad = sctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, 'rgba(22, 21, 15, 0.30)');
  grad.addColorStop(0.45, 'rgba(22, 21, 15, 0.13)');
  grad.addColorStop(1, 'rgba(22, 21, 15, 0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 128, 128);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  shadowTex.colorSpace = THREE.SRGBColorSpace;
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex, transparent: true, depthWrite: false, opacity: 1,
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.002;
  shadow.renderOrder = -1;
  scene.add(shadow);

  /* ---------------- heel-strike markers ---------------- */
  const markerGeo = new THREE.RingGeometry(0.05, 0.072, 24);
  const markers = [];
  const markerPool = [];

  function spawnMarker(x, z, side) {
    let m = markerPool.pop();
    if (!m) {
      const mat = new THREE.MeshBasicMaterial({
        color: ACCENT, transparent: true, opacity: 0.85, side: THREE.DoubleSide,
      });
      m = new THREE.Mesh(markerGeo, mat);
      m.rotation.x = -Math.PI / 2;
    }
    m.material.opacity = 0.9;
    m.position.set(x, 0.004, z);
    m.scale.setScalar(0.7);
    scene.add(m);
    markers.push({ mesh: m, life: 1, side });
  }

  /* ---------------- analysis overlay ----------------
     Joint vectors drawn as thin cylinders rather than GL lines: a 1px line
     is invisible against a light background and the whole point of the
     overlay is to be legible. */
  const overlay = new THREE.Group();
  overlay.visible = false;
  scene.add(overlay);

  // depthTest off -> the vectors draw over the body like an X-ray overlay
  const vectorMat = new THREE.MeshBasicMaterial({
    color: ACCENT, transparent: true, opacity: 0.95, depthTest: false,
  });
  const vectors = [];
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 6), vectorMat);
    m.renderOrder = 10;
    overlay.add(m);
    vectors.push(m);
  }

  // joint nodes
  const nodeMat = new THREE.MeshBasicMaterial({
    color: 0x16150f, transparent: true, opacity: 0.92, depthTest: false,
  });
  const nodes = [];
  for (let i = 0; i < 8; i++) {
    const n = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 12), nodeMat);
    n.renderOrder = 11;
    overlay.add(n);
    nodes.push(n);
  }

  // ground-contact force markers: a disc under each foot in contact
  const forceMat = new THREE.MeshBasicMaterial({
    color: ACCENT, transparent: true, opacity: 0.4, side: THREE.DoubleSide,
    depthTest: false,
  });
  const forces = [];
  for (let i = 0; i < 2; i++) {
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.13, 24), forceMat);
    f.rotation.x = -Math.PI / 2;
    f.renderOrder = 9;
    overlay.add(f);
    forces.push(f);
  }

  const UP = new THREE.Vector3(0, 1, 0);
  const _dir = new THREE.Vector3();
  const _mid = new THREE.Vector3();

  // place a cylinder between two points
  function segment(mesh, from, to) {
    _dir.subVectors(to, from);
    const len = _dir.length();
    if (len < 1e-5) { mesh.visible = false; return; }
    mesh.visible = true;
    _mid.addVectors(from, to).multiplyScalar(0.5);
    mesh.position.copy(_mid);
    mesh.quaternion.setFromUnitVectors(UP, _dir.normalize());
    mesh.scale.set(1, len, 1);
  }

  /* ---------------- state ---------------- */
  const state = {
    cycleRate: 0.62,        // cycles per second
    phase: 0,
    paused: false,
    showOverlay: false,
    dragging: false,
    lastX: 0, lastY: 0,
    camTheta: 0.55,
    camPhi: 1.16,
    camDist: 3.95,
    camTargetTheta: 0.55,
    camTargetPhi: 1.16,
    camTargetDist: 3.95,
    targetY: 0.95,
    footPrevY: [0, 0],
    footDown: [false, false],
    stepCount: 0,
    lastStrike: -1,
    dragMoved: 0,
  };
  let walkDistance = 0;

  /* ---------------- interaction ---------------- */
  const el = renderer.domElement;

  el.addEventListener('pointerdown', (e) => {
    state.dragging = true;
    state.dragMoved = 0;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.lastY = e.clientY;
    try { el.setPointerCapture(e.pointerId); } catch (_) {}
  });

  el.addEventListener('pointermove', (e) => {
    if (!state.dragging) return;
    const dx = e.clientX - state.lastX;
    const dy = e.clientY - state.lastY;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.dragMoved += Math.abs(dx) + Math.abs(dy);
    // On touch, a vertical swipe belongs to the page; only horizontal
    // movement orbits the camera, so the page never feels stuck.
    const vertical = e.pointerType === 'touch' ? dy : 0;
    state.camTargetTheta -= dx * 0.006;
    state.camTargetPhi = clamp(state.camTargetPhi - vertical * 0.005, 0.35, 1.48);
    requestRender();
  });

  function endDrag(e) {
    if (!state.dragging) return;
    state.dragging = false;
    try { el.releasePointerCapture(e.pointerId); } catch (_) {}
  }
  el.addEventListener('pointerup', endDrag);
  el.addEventListener('pointercancel', endDrag);

  el.addEventListener('click', (e) => {
    // only toggle when it was a click, not the end of a drag
    if (state.dragMoved > 6) return;
    state.showOverlay = !state.showOverlay;
    overlay.visible = state.showOverlay;
    el.style.cursor = state.showOverlay ? 'crosshair' : 'grab';
    requestRender();
  });

  el.addEventListener('wheel', (e) => {
    e.preventDefault();
    state.cycleRate = clamp(state.cycleRate - e.deltaY * 0.0012, 0.18, 1.5);
    requestRender();
  }, { passive: false });

  /* ---------------- resize ---------------- */
  // Frame the rig based on the stage size: a narrow stage needs more headroom
  // at the bottom because the telemetry readout overlays it there.
  function frameFor(w, h) {
    // Match the CSS breakpoint at which the readout becomes a full-width bar
    // across the bottom of the stage.
    const narrow = window.matchMedia('(max-width: 620px)').matches;
    // The telemetry readout sits over the bottom of the stage, so the rig is
    // framed slightly high and a little further back to keep the feet clear.
    return {
      targetY: narrow ? 0.72 : 0.88,
      dist: narrow ? 4.35 : 4.1,
    };
  }

  const ro = new ResizeObserver(() => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const f = frameFor(w, h);
    state.camTargetDist = f.dist;
    state.targetY = f.targetY;
    if (!state.dragging) state.camDist = f.dist;
    requestRender();
  });
  ro.observe(container);

  /* ---------------- animation ---------------- */
  const clock = new THREE.Clock();
  let raf = 0;
  let telemetryAcc = 0;

  function setRotation(obj, rx, ry, rz) {
    obj.rotation.set(rx, ry, rz);
  }

  const footWorld = new THREE.Vector3();

  function update(t) {
    const dt = Math.min(clock.getDelta(), 0.05);
    const time = clock.elapsedTime;

    /* ---- camera ---- */
    state.camTheta += (state.camTargetTheta - state.camTheta) * 0.12;
    state.camPhi += (state.camTargetPhi - state.camPhi) * 0.12;
    state.camDist += (state.camTargetDist - state.camDist) * 0.12;
    const cx = Math.sin(state.camPhi) * Math.sin(state.camTheta);
    const cy = Math.cos(state.camPhi);
    const cz = Math.sin(state.camPhi) * Math.cos(state.camTheta);
    // orbit around a target at mid-torso so the whole figure stays in frame
    const TARGET_Y = state.targetY;
    camera.position.set(cx * state.camDist, TARGET_Y + cy * state.camDist, cz * state.camDist);
    camera.lookAt(0, TARGET_Y, 0);

    /* ---- walk cycle ---- */
    const rate = reduced ? 0.35 : state.cycleRate;
    if (!state.paused) state.phase = (state.phase + dt * rate) % 1;
    const p = state.phase * Math.PI * 2;

    // pelvis bob: two dips per cycle (one per step)
    const bob = Math.abs(Math.sin(p)) * 0.032;
    pelvis.position.y = RIG.hip - bob;
    pelvis.rotation.z = Math.sin(p) * 0.028;
    pelvis.rotation.y = Math.sin(p) * 0.10;

    // Treadmill: the figure stays put and the grid scrolls past it, so the
    // rig never drifts out of frame while still reading as forward travel.
    walkDistance += dt * rate * 1.15;

    legs.forEach((leg, i) => {
      const ph = p + (i === 0 ? 0 : Math.PI);
      const swing = Math.sin(ph);

      // hip: forward/back swing, biased so the stance leg stays under the body
      // (radians — 0.42 rad ≈ 24°)
      leg.hipPivot.rotation.x = swing * 0.42;

      // knee flexes on the forward swing, straightens at contact
      const flex = Math.max(0, Math.sin(ph + 0.9)) * 0.95 + 0.10;
      leg.kneePivot.rotation.x = -flex;

      // ankle keeps the foot roughly flat through stance
      leg.anklePivot.rotation.x = Math.max(0, -swing) * 0.28 - 0.06;

      // arms counter-swing
      const arm = arms[i];
      arm.shoulderPivot.rotation.x = -swing * 0.34;
      arm.elbowPivot.rotation.x = -0.28 - Math.max(0, swing) * 0.35;
    });

    // head counter-rotates slightly to look forward
    head.pivot.rotation.y = -pelvis.rotation.y * 0.6;

    // grid scroll
    grid.position.z = -(walkDistance % 0.5);

    // contact shadow follows the rig
    shadow.position.x = 0;
    shadow.position.z = 0;
    shadow.scale.setScalar(1 + bob * 2);

    /* ---- heel strike detection ---- */
    legs.forEach((leg, i) => {
      leg.footMesh.getWorldPosition(footWorld);
      const y = footWorld.y;
      const wasDown = state.footDown[i];
      const isDown = y < 0.09;
      if (isDown && !wasDown) {
        spawnMarker(footWorld.x, footWorld.z, leg.side);
        state.stepCount++;
      }
      state.footDown[i] = isDown;
      state.footPrevY[i] = y;
    });

    // fade + recycle markers
    for (let i = markers.length - 1; i >= 0; i--) {
      const m = markers[i];
      m.life -= dt * 1.6;
      if (m.life <= 0) {
        scene.remove(m.mesh);
        markerPool.push(m.mesh);
        markers.splice(i, 1);
        continue;
      }
      m.mesh.material.opacity = m.life * 0.9;
      m.mesh.scale.setScalar(0.7 + (1 - m.life) * 0.9);
    }

    /* ---- analysis overlay ---- */
    if (state.showOverlay) {
      let vi = 0;
      let ni = 0;
      const hip = new THREE.Vector3(), knee = new THREE.Vector3(), ankle = new THREE.Vector3();
      const sh = new THREE.Vector3(), el2 = new THREE.Vector3();

      legs.forEach((leg, i) => {
        leg.thigh.pivot.getWorldPosition(hip);
        leg.kneePivot.getWorldPosition(knee);
        leg.anklePivot.getWorldPosition(ankle);
        segment(vectors[vi++], hip, knee);
        segment(vectors[vi++], knee, ankle);
        nodes[ni++].position.copy(knee);
        nodes[ni++].position.copy(ankle);
        // contact force disc under a foot that is on the ground
        const inContact = leg.footMesh.getWorldPosition(footWorld).y < 0.09;
        forces[i].visible = inContact;
        if (inContact) forces[i].position.set(footWorld.x, 0.006, footWorld.z);
      });

      arms.forEach((arm) => {
        arm.upper.pivot.getWorldPosition(sh);
        arm.elbowPivot.getWorldPosition(el2);
        segment(vectors[vi++], sh, el2);
      });

      for (let i = vi; i < vectors.length; i++) vectors[i].visible = false;
      for (let i = ni; i < nodes.length; i++) nodes[i].visible = false;
      for (let i = 0; i < ni; i++) nodes[i].visible = true;
    }

    /* ---- telemetry readout ---- */
    telemetryAcc += dt;
    if (telemetryAcc > 0.18) {
      telemetryAcc = 0;
      const cadence = rate * 120;               // 2 steps per cycle
      const stride = RIG.thigh + RIG.shin + RIG.foot * 0.5;
      const ground = 0;
      onTelemetry({
        cadence: Math.round(cadence),
        stride: Math.round(stride * 100),
        steps: state.stepCount,
        phase: state.phase,
        contact: state.footDown[0] || state.footDown[1] ? 'CONTACT' : 'SWING',
        speed: (cadence * stride / 60 * 100).toFixed(0),
      });
    }

    renderer.render(scene, camera);
  }

  function loop() {
    raf = requestAnimationFrame(loop);
    update();
  }

  // Apply the initial framing before the first render.
  {
    const f = frameFor(container.clientWidth || 520, container.clientHeight || 520);
    state.camDist = f.dist;
    state.camTargetDist = f.dist;
    state.targetY = f.targetY;
  }

  // First frame immediately so the canvas is never blank.
  update();
  if (!reduced) loop();

  /* In reduced-motion mode there is no animation loop, so any interaction
     (drag / scroll / click) has to trigger a redraw itself. */
  function requestRender() {
    if (reduced) update();
  }

  /* ---- pause when the tab is hidden (saves battery) ---- */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else if (!raf && !reduced) {
      clock.getDelta();
      loop();
    }
  });

  return {
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.dispose();
      el.remove();
    },

    /* ---- control surface, used by the hero console ---- */

    // Pause / resume the walk cycle.
    setPaused(paused) {
      state.paused = !!paused;
      requestRender();
      return state.paused;
    },
    isPaused() {
      return state.paused;
    },

    // Cadence in steps per minute. The rig runs at two steps per cycle.
    setCadence(spm) {
      const steps = clamp(spm, 30, 200);
      state.cycleRate = steps / 120;
      requestRender();
      return steps;
    },
    getCadence() {
      return Math.round(state.cycleRate * 120);
    },

    // Scrub to a point in the walk cycle (0 = 1, 1 = just before 1).
    setPhase(phase) {
      state.phase = ((phase % 1) + 1) % 1;
      requestRender();
      return state.phase;
    },
    getPhase() {
      return state.phase;
    },

    // Show or hide the analysis overlay.
    setOverlay(on) {
      state.showOverlay = !!on;
      overlay.visible = state.showOverlay;
      el.style.cursor = state.showOverlay ? 'crosshair' : 'grab';
      requestRender();
      return state.showOverlay;
    },
    isOverlay() {
      return state.showOverlay;
    },
  };
}
