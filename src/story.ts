import { useSyncExternalStore } from 'react';

/**
 * The scroll position expressed as a story. Section 0 starts at 0, section 1 at
 * 1 and so on, so 2.5 is halfway through Education. The 3D scene reads `story`
 * every frame; React only hears about the values that change the page.
 */
export const story = {
  /** Where the scroll says we are, and the eased value the scene uses. */
  target: 0,
  now: 0,
  /** 0 to 1 as the opening plays. */
  intro: 0,
  pointer: { x: 0, y: 0 },
  /** Seconds since the hero kite was last nudged into a loop. */
  loopAt: -10,
  mobile: false,
};

export interface Ui {
  section: number;
  skill: number;
  lanterns: number;
  honour: number;
  night: boolean;
  project: string | null;
  ready: boolean;
}

let ui: Ui = { section: 0, skill: 0, lanterns: 0, honour: 0, night: false, project: null, ready: false };
const listeners = new Set<() => void>();

export function setUi(patch: Partial<Ui>) {
  const changed = (Object.keys(patch) as (keyof Ui)[]).some((k) => patch[k] !== ui[k]);
  if (!changed) return;
  ui = { ...ui, ...patch };
  listeners.forEach((l) => l());
}

export const getUi = () => ui;

export function useUi<T>(pick: (u: Ui) => T): T {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => pick(ui),
  );
}

/** Set by a tap on a skill or an honour, and cleared as soon as the page scrolls on. */
export const override = { skill: -1, at: 0, launches: 0, honour: -1, honourAt: 0, honours: 0 };

// ------------------------------------------------------------------ maths

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt));

/**
 * Smooth interpolation through keyframes that never overshoots them
 * (Fritsch-Carlson), so holding a pose really does hold it.
 */
export function track(keys: [number, number[]][]) {
  const n = keys.length;
  const dim = keys[0][1].length;
  const slopes = keys.map(() => new Array<number>(dim).fill(0));
  for (let d = 0; d < dim; d++) {
    const sec = [];
    for (let i = 0; i < n - 1; i++) sec.push((keys[i + 1][1][d] - keys[i][1][d]) / (keys[i + 1][0] - keys[i][0]));
    for (let i = 1; i < n - 1; i++) {
      const a = sec[i - 1], b = sec[i];
      slopes[i][d] = a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    }
  }
  return (s: number, out: number[] = []) => {
    let i = 0;
    while (i < n - 2 && s > keys[i + 1][0]) i++;
    const [s0, a] = keys[i], [s1, b] = keys[i + 1];
    const h = s1 - s0, t = clamp((s - s0) / h), t2 = t * t, t3 = t2 * t;
    for (let d = 0; d < dim; d++)
      out[d] = (2 * t3 - 3 * t2 + 1) * a[d] + (t3 - 2 * t2 + t) * h * slopes[i][d] + (-2 * t3 + 3 * t2) * b[d] + (t3 - t2) * h * slopes[i + 1][d];
    return out;
  };
}
