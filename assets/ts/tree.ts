/* Portfolio — the particle tree
 *
 * Grows the tree that the page transition draws. The same numbers come out
 * every time, so the tree one page ends on is the tree the next page starts with.
 */

export interface Tree {
  /** x, y, z of every dot: the root is at 0, 0, 0 and the top at y = 1. */
  at: Float32Array;
  /** 0 = wood, 1 = leaf, one per dot. */
  leaf: Float32Array;
  /** A fixed random number from 0 to 1, one per dot. */
  seed: Float32Array;
  /** How far the crown reaches to either side of the root. */
  reach: number;
}

type V = [number, number, number];

/** A small repeatable random generator (mulberry32). */
function randomFrom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LEVELS = 5;
const LEAVES = 40;         // round the end of every twig

export function growTree(): Tree {
  const rnd = randomFrom(11);
  const at: number[] = [], leaf: number[] = [], seed: number[] = [];
  const dot = (p: V, isLeaf: number) => { at.push(...p); leaf.push(isLeaf); seed.push(rnd()); };

  /** A random point in a ball, as an offset. */
  const puff = (r: number): V => {
    const y = rnd() * 2 - 1, a = rnd() * Math.PI * 2, d = r * Math.cbrt(rnd()), s = Math.sqrt(1 - y * y);
    return [d * s * Math.cos(a), d * y, d * s * Math.sin(a)];
  };

  const branch = (from: V, lean: number, turn: number, length: number, thick: number, level: number) => {
    const dir: V = [Math.sin(lean) * Math.cos(turn), Math.cos(lean), Math.sin(lean) * Math.sin(turn)];
    const along = (t: number): V => {
      // A slight bow, so no branch is a straight stick.
      const bow = Math.sin(t * Math.PI) * length * 0.07;
      return [from[0] + dir[0] * length * t + bow * Math.sin(turn), from[1] + dir[1] * length * t, from[2] + dir[2] * length * t + bow];
    };
    const count = Math.round(length * (160 + thick * 60000));
    for (let i = 0; i < count; i++) {
      const t = rnd(), p = along(t);
      const flare = level === 0 ? 1 + 1.3 * Math.pow(1 - t, 6) : 1;   // the foot of the trunk spreads
      const o = puff(thick * flare * (1 - 0.35 * t));
      dot([p[0] + o[0], p[1] + o[1] * 0.3, p[2] + o[2]], 0);
    }

    const end = along(1);
    if (level >= LEVELS - 2) {
      for (let i = 0; i < LEAVES; i++) {
        const o = puff(0.1);
        dot([end[0] + o[0], end[1] + o[1] * 0.85, end[2] + o[2]], 1);
      }
    }
    if (level === LEVELS - 1) return;
    // Three branches round a leader that keeps climbing make a round crown.
    const start = rnd() * Math.PI * 2;
    for (let i = 0; i < 3; i++) {
      const a = start + (i * Math.PI * 2) / 3 + (rnd() - 0.5) * 0.7;
      const l = Math.min(1.6, lean * 0.5 + 0.55 + rnd() * 0.3);
      branch(end, l, lean > 0.1 && i === 0 ? turn : a, length * (0.6 + rnd() * 0.12), thick * 0.56, level + 1);
    }
    if (level < LEVELS - 2) branch(end, lean * 0.45, turn, length * 0.72, thick * 0.66, level + 1);
  };
  branch([0, 0, 0], 0.03, 0.6, 0.3, 0.032, 0);

  let top = 0, left = 0, right = 0;
  for (let i = 0; i < at.length; i += 3) {
    top = Math.max(top, at[i + 1]!); left = Math.min(left, at[i]!); right = Math.max(right, at[i]!);
  }
  return {
    at: Float32Array.from(at, (v) => v / top),
    leaf: Float32Array.from(leaf),
    seed: Float32Array.from(seed),
    reach: Math.max(right, -left) / top,
  };
}
