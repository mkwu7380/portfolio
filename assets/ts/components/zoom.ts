/* Full-screen pictures: pinch, double tap, wheel or the buttons to zoom, drag to
 * look around, swipe sideways for the next one, pull down to close.
 */
import { calm, clamp, need } from '../dom.js';
import { onDrag, onPinch } from './gestures.js';

export interface Picture { src: string; alt: string }

const MAX = 4;

let show: ((pictures: Picture[], at: number) => void) | null = null;

/** Open the viewer. It is built the first time somebody asks for it. */
export function openViewer(pictures: Picture[], at: number): void {
  show ??= build();
  show(pictures, at);
}

function build() {
  const box = document.createElement('dialog');
  box.className = 'viewer';
  box.setAttribute('aria-label', 'Picture');
  box.innerHTML = `
    <div class="viewer-stage"><img alt="" draggable="false"></div>
    <button type="button" class="viewer-close" data-do="close">Close</button>
    <div class="viewer-bar">
      <button type="button" data-do="prev" aria-label="Previous picture">\u2190</button>
      <button type="button" data-do="out" aria-label="Zoom out">\u2212</button>
      <output aria-live="polite">100%</output>
      <button type="button" data-do="in" aria-label="Zoom in">+</button>
      <button type="button" data-do="next" aria-label="Next picture">\u2192</button>
    </div>`;
  document.body.append(box);
  const stage = need(box, '.viewer-stage'), img = need<HTMLImageElement>(box, 'img'), size = need(box, 'output');
  const button = (name: string) => need<HTMLButtonElement>(box, `[data-do=${name}]`);

  let pictures: Picture[] = [], at = 0;
  let scale = 1, x = 0, y = 0;            // where the picture is
  let sx = 0, sy = 0, pinching = false;   // where it was when the finger came down
  let tap = { t: 0, x: 0, y: 0 };

  const place = () => {
    img.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    size.textContent = `${Math.round(scale * 100)}%`;
    button('out').disabled = scale <= 1;
    button('in').disabled = scale >= MAX;
  };
  // Never lose the picture off the edge.
  const keep = () => {
    const mx = Math.max(0, (img.offsetWidth * scale - stage.clientWidth) / 2);
    const my = Math.max(0, (img.offsetHeight * scale - stage.clientHeight) / 2);
    x = clamp(x, -mx, mx);
    y = clamp(y, -my, my);
  };
  /** Zoom so the point under the finger stays under the finger. */
  function zoomTo(next: number, px = innerWidth / 2, py = innerHeight / 2) {
    next = clamp(next, 1, MAX);
    const r = stage.getBoundingClientRect();
    const cx = px - r.left - r.width / 2, cy = py - r.top - r.height / 2;
    x = cx - ((cx - x) * next) / scale;
    y = cy - ((cy - y) * next) / scale;
    scale = next;
    keep();
    place();
  }
  function go(i: number) {
    at = clamp(i, 0, pictures.length - 1);
    img.src = pictures[at].src;
    img.alt = pictures[at].alt;
    scale = 1;
    x = y = 0;
    button('prev').disabled = at === 0;
    button('next').disabled = at === pictures.length - 1;
    place();
  }

  onPinch(stage, {
    start: () => {
      pinching = true;
      stage.classList.add('is-held');
    },
    zoom: (by, px, py) => zoomTo(scale * by, px, py),
  });
  onDrag(stage, {
    start() {
      sx = x;
      sy = y;
      pinching = false;
      stage.classList.add('is-held');
    },
    move(dx, dy) {
      if (pinching) return;
      if (scale > 1) {
        x = sx + dx;
        y = sy + dy;
        keep();
      } else if (Math.abs(dx) > Math.abs(dy)) {
        x = dx;
        y = 0;
      } else {
        x = 0;
        y = Math.max(0, dy);
      }
      box.style.setProperty('--fade', String(scale > 1 ? 0 : clamp(y / 400)));
      place();
    },
    end(dx, dy, vx, vy) {
      stage.classList.remove('is-held');
      box.style.removeProperty('--fade');
      if (pinching) return;
      if (scale > 1) return;
      if (y > 0 && (dy > 120 || vy > 0.6)) { box.close(); return; }
      const step = Math.abs(dx) > Math.abs(dy) && (Math.abs(dx) > 60 || Math.abs(vx) > 0.5) ? -Math.sign(dx) : 0;
      if (step && pictures[at + step]) go(at + step);
      else {
        x = y = 0;
        place();
      }
    },
  });
  // Double tap, written out because a phone may keep dblclick to itself.
  stage.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 30 && e.timeStamp - tap.t < 320) {
      zoomTo(scale > 1 ? 1 : 2.5, e.clientX, e.clientY);
      tap.t = 0;
    } else tap = { t: e.timeStamp, x: e.clientX, y: e.clientY };
  });
  stage.addEventListener('wheel', (e) => {
    if (e.ctrlKey) return; // the pinch handler has it
    e.preventDefault();
    zoomTo(scale * Math.exp(-e.deltaY * 0.002), e.clientX, e.clientY);
  }, { passive: false });

  const actions: Record<string, () => void> = {
    close: () => box.close(),
    prev: () => go(at - 1),
    next: () => go(at + 1),
    in: () => zoomTo(scale * 1.5),
    out: () => zoomTo(scale / 1.5),
  };
  box.addEventListener('click', (e) => {
    const name = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-do]')?.dataset.do : undefined;
    if (name) actions[name]();
  });
  const keys: Record<string, string> = { ArrowLeft: 'prev', ArrowRight: 'next', '+': 'in', '=': 'in', '-': 'out' };
  box.addEventListener('keydown', (e) => {
    const name = keys[e.key];
    if (!name || button(name).disabled) return;
    e.preventDefault();
    actions[name]();
  });
  addEventListener('resize', () => { keep(); place(); });
  box.classList.toggle('is-calm', calm);

  return (list: Picture[], i: number) => {
    pictures = list;
    go(i);
    box.showModal();
  };
}
