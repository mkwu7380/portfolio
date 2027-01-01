/* A panel that rises from the bottom of a phone, like a sheet in an iPhone app.
 *
 * Pull the handle up for the tall size, down for the half size, further down or
 * with a flick to close. On a wide screen the panel is an ordinary dialog and
 * the handle is hidden, so nothing here moves it.
 */
import { calm, clamp } from '../dom.js';
import { onDrag } from './gestures.js';

const HALF = 0.55;
const TALL = 0.94;

export interface Sheet {
  open(): void;
}

export function makeSheet(overlay: HTMLElement, panel: HTMLElement, close: () => void): Sheet {
  const grip = document.createElement('button');
  grip.type = 'button';
  grip.className = 'sheet-grip';
  grip.tabIndex = -1;
  panel.prepend(grip);

  let tall = true;
  let base = 0;
  let moved = false;

  const set = (next: boolean) => {
    tall = next;
    panel.style.removeProperty('height');
    panel.classList.toggle('is-half', !tall);
    grip.setAttribute('aria-label', tall ? 'Make the panel smaller' : 'Make the panel bigger');
  };

  // The keyboard covers the bottom of the page, so the overlay follows the part
  // of the screen that is still visible.
  const view = window.visualViewport;
  const fit = () => {
    if (overlay.hidden || !view) return;
    overlay.style.setProperty('--view-top', `${view.offsetTop}px`);
    overlay.style.setProperty('--view-height', `${view.height}px`);
  };
  view?.addEventListener('resize', fit);
  view?.addEventListener('scroll', fit);

  onDrag(grip, {
    start() {
      base = panel.offsetHeight;
      moved = false;
      panel.classList.add('is-held');
    },
    move(_dx, dy) {
      if (Math.abs(dy) > 4) moved = true;
      if (moved) panel.style.height = `${clamp(base - dy, 0, overlay.clientHeight * TALL)}px`;
    },
    end(_dx, dy, _vx, vy) {
      panel.classList.remove('is-held');
      if (!moved) return;
      // Where the panel would come to rest if it kept its speed for a moment.
      const rest = (base - dy - vy * 180) / overlay.clientHeight;
      if (rest < HALF * 0.6) {
        if (calm) { close(); return; }
        panel.style.height = '0px';
        window.setTimeout(close, 220);
      } else set(rest > (HALF + TALL) / 2);
    },
  });
  grip.addEventListener('click', () => { if (!moved) set(!tall); });

  return {
    open() {
      set(true);
      fit();
    },
  };
}
