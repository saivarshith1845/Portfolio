import { lerp } from '../story';

/** Simple line drawings, used by the fireworks, the lanterns and the stars. */
export type Stroke = [number, number][];

export function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number, n = 40): Stroke {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });
}

/** n points spaced evenly along a set of strokes. */
export function along(strokes: Stroke[], n: number): Stroke {
  const runs = strokes.flatMap((s) => s.slice(1).map((b, i) => ({ a: s[i], b, len: Math.hypot(b[0] - s[i][0], b[1] - s[i][1]) })));
  const total = runs.reduce((t, r) => t + r.len, 0);
  let k = 0, before = 0;
  return Array.from({ length: n }, (_, i) => {
    const want = (i / (n - 1)) * total;
    while (k < runs.length - 1 && before + runs[k].len < want) before += runs[k++].len;
    const { a, b, len } = runs[k], f = Math.min(1, (want - before) / (len || 1));
    return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
  });
}

export const three: Stroke[] = [[...arc(0, 0.53, 0.545, 0.47, 158, -82, 80), ...arc(0, -0.47, 0.615, 0.53, 82, -158, 80)]];
export const patang: Stroke[] = [
  [[0, 1], [0.85, 0.1], [0, -1], [-0.85, 0.1], [0, 1]],
  [[0, 1], [0, -1]],
  [[-0.85, 0.1], [-0.45, 0.4], [0, 0.5], [0.45, 0.4], [0.85, 0.1]],
  [[0, -1], [-0.2, -1.36], [0.2, -1.36], [0, -1]],
];
export const rupee: Stroke[] = [
  [[-0.65, 1], [0.65, 1]],
  [[-0.65, 0.56], [0.65, 0.56]],
  [[-0.65, 1], ...arc(-0.1, 0.56, 0.5, 0.44, 90, -90, 20), [-0.65, 0.12], [0.45, -1]],
];
