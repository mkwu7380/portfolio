/* Finger gestures the components share. */

interface Pinch {
  /** Two fingers are down. */
  start?(): void;
  /** Grow or shrink by this factor, around this point on the screen. */
  zoom(by: number, x: number, y: number): void;
}

/** Two fingers on a touch screen, or a pinch on a trackpad (a wheel event with Ctrl). */
export function onPinch(el: HTMLElement, { start, zoom }: Pinch): void {
  const fingers = new Map<number, { x: number; y: number }>();
  const spread = () => {
    const [a, b] = [...fingers.values()];
    return { gap: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  el.addEventListener('pointerdown', (e) => {
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 2) start?.();
  });
  el.addEventListener('pointermove', (e) => {
    if (!fingers.has(e.pointerId)) return;
    const was = fingers.size === 2 ? spread() : null;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!was) return;
    const now = spread();
    if (was.gap > 0) zoom(now.gap / was.gap, now.x, now.y);
  });
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    el.addEventListener(end, (e) => fingers.delete(e.pointerId));
  }
  el.addEventListener('wheel', (e) => {
    if (!e.ctrlKey) return; // plain scrolling belongs to the page
    e.preventDefault();
    zoom(Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY);
  }, { passive: false });
}

interface Drag {
  start?(): void;
  move(dx: number, dy: number): void;
  /** Let go: how far it went, and how fast it was going (pixels per millisecond). */
  end(dx: number, dy: number, vx: number, vy: number): void;
}

/** One finger, or the mouse button, moving something. */
export function onDrag(el: HTMLElement, { start, move, end }: Drag): void {
  let from: { id: number; x: number; y: number } | null = null;
  let last = { x: 0, y: 0, t: 0 }, vx = 0, vy = 0;
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    from = { id: e.pointerId, x: e.clientX, y: e.clientY };
    last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    vx = vy = 0;
    el.setPointerCapture(e.pointerId);
    start?.();
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== from?.id) return;
    const dt = Math.max(1, e.timeStamp - last.t);
    vx = vx * 0.4 + ((e.clientX - last.x) / dt) * 0.6;
    vy = vy * 0.4 + ((e.clientY - last.y) / dt) * 0.6;
    last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    move(e.clientX - from.x, e.clientY - from.y);
  });
  const drop = (e: PointerEvent) => {
    if (e.pointerId !== from?.id) return;
    const { x, y } = from;
    from = null;
    // A finger that stopped before letting go is not a flick.
    if (e.timeStamp - last.t > 80) vx = vy = 0;
    end(last.x - x, last.y - y, vx, vy);
  };
  el.addEventListener('pointerup', drop);
  el.addEventListener('pointercancel', drop);
}
