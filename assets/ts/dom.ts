/* Small helpers every module shares. */

/** The visitor asked their device for less motion. */
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const clamp = (x: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, x));

/** The first match, or an error that names what the markup is missing. */
export function need<T extends Element = HTMLElement>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`Missing ${selector}`);
  return el;
}

export const all = <T extends Element = HTMLElement>(root: ParentNode, selector: string): T[] =>
  [...root.querySelectorAll<T>(selector)];

/** The nearest match around whatever an event started on. */
export const closest = <T extends Element = HTMLElement>(e: Event, selector: string): T | null =>
  e.target instanceof Element ? e.target.closest<T>(selector) : null;
