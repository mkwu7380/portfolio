/* Hero console — controls for the gait rig.
 *
 * The scene itself lives in hero-scene.js and is driven through the small
 * control surface it exposes. This module only wires the DOM to it.
 */

import { createGaitScene } from './hero-scene.js';

const stage = document.getElementById('heroStage');
if (stage) {
  const consoleEl = document.getElementById('heroConsole');
  const fallbackEl = document.getElementById('stageFallback');

  const outCadence = document.getElementById('outCadence');
  const outStride = document.getElementById('outStride');
  const outContact = document.getElementById('outContact');
  const outSteps = document.getElementById('outSteps');
  const outPhase = document.getElementById('outPhase');

  const btnPlay = document.getElementById('rigPlay');
  const btnAnalysis = document.getElementById('rigAnalysis');
  const sliderCadence = document.getElementById('rigCadence');
  const sliderPhase = document.getElementById('rigPhase');
  const valCadence = document.getElementById('rigCadenceVal');
  const valPhase = document.getElementById('rigPhaseVal');

  let scene = null;
  let steps = 0;

  const telemetry = {
    cadence: 0,
    stride: 0,
    steps: 0,
    phase: 0,
    contact: 'SWING',
    speed: 0,
  };

  function paintTelemetry(t) {
    if (outCadence) outCadence.textContent = t.cadence;
    if (outStride) outStride.textContent = t.stride;
    if (outContact) {
      outContact.textContent = t.contact === 'CONTACT' ? '58%' : '0%';
      outContact.classList.toggle('is-contact', t.contact === 'CONTACT');
    }
    if (outSteps) outSteps.textContent = t.steps;
    if (outPhase) outPhase.textContent = `${Math.round(t.phase * 100)}%`;
    steps = t.steps;
  }

  function showFallback(err) {
    console.warn('[hero] WebGL scene unavailable:', err);
    if (fallbackEl) fallbackEl.hidden = false;
    stage.classList.add('is-fallback');
    if (consoleEl) consoleEl.hidden = true;
    // The static panel carries the same numbers the live scene would.
    if (outCadence) outCadence.textContent = '74';
    if (outStride) outStride.textContent = '99';
    if (outContact) outContact.textContent = '58%';
  }

  try {
    scene = createGaitScene(stage, { onTelemetry: paintTelemetry });
  } catch (err) {
    showFallback(err);
  }

  // The scene returns null when the browser cannot give it a WebGL
  // context, so the failure shows up here rather than as an exception.
  if (!scene) showFallback(new Error('no WebGL context'));

  if (scene && consoleEl) {
    consoleEl.hidden = false;

    /* ---- play / pause ---- */
    if (btnPlay) {
      const syncPlay = () => {
        const paused = scene.isPaused();
        btnPlay.setAttribute('aria-pressed', String(paused));
        btnPlay.dataset.state = paused ? 'paused' : 'playing';
        const label = btnPlay.querySelector('[data-rig-play-label]');
        if (label) label.textContent = paused ? 'Resume' : 'Pause';
      };
      btnPlay.addEventListener('click', () => { scene.setPaused(!scene.isPaused()); syncPlay(); });
      syncPlay();
    }

    /* ---- cadence ---- */
    if (sliderCadence && valCadence) {
      const current = scene.getCadence();
      sliderCadence.value = String(current);
      valCadence.textContent = `${current} spm`;
      sliderCadence.addEventListener('input', () => {
        const v = scene.setCadence(Number(sliderCadence.value));
        valCadence.textContent = `${v} spm`;
      });
    }

    /* ---- phase scrub ---- */
    if (sliderPhase && valPhase) {
      sliderPhase.addEventListener('input', () => {
        const p = scene.setPhase(Number(sliderPhase.value) / 100);
        valPhase.textContent = `${Math.round(p * 100)}%`;
      });
      // Keep the scrubber following the live cycle while it is not being
      // dragged, so it reads as a real phase indicator.
      let dragging = false;
      sliderPhase.addEventListener('pointerdown', () => { dragging = true; });
      window.addEventListener('pointerup', () => { dragging = false; });
      window.setInterval(() => {
        if (dragging || scene.isPaused()) return;
        const p = scene.getPhase();
        sliderPhase.value = String(Math.round(p * 100));
        valPhase.textContent = `${Math.round(p * 100)}%`;
      }, 120);
    }

    /* ---- analysis overlay ---- */
    if (btnAnalysis) {
      const syncAnalysis = () => {
        const on = scene.isOverlay();
        btnAnalysis.setAttribute('aria-pressed', String(on));
        btnAnalysis.classList.toggle('is-active', on);
        const label = btnAnalysis.querySelector('[data-rig-analysis-label]');
        if (label) label.textContent = on ? 'Hide vectors' : 'Show vectors';
      };
      btnAnalysis.addEventListener('click', () => { scene.setOverlay(!scene.isOverlay()); syncAnalysis(); });
      syncAnalysis();
    }

    // Release the GPU when the page is hidden for a while.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (scene && !scene.isPaused()) scene.setPaused(true);
      }
    });
  }
}
