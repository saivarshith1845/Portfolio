import { Color } from 'three';

/**
 * What the flock builds. A shape hands out one place and one colour per kite,
 * then says where that place has moved to at any moment, so the shapes live:
 * the page turns, the heart beats, the world goes round.
 */
export interface Shape {
  color: Float32Array;
  /** Writes x, y, z and a size into out. */
  at: (i: number, t: number, out: Float32Array) => void;
}

const PAPER = '#fff3dc', GOLD = '#ffc02e', PINK = '#ff2f7d', RED = '#ff3148', BLUE = '#5f8dff', CREAM = '#ffe9c9', INK = '#39294d', SEA = '#4aa3e8', LAND = '#5fce7a', SNOW = '#ffffff';

let seed = 3;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** Places in order, then dealt out at random so a shape never builds from one side. */
class Deal {
  private order: number[];
  private k = 0;
  color: Float32Array;
  a: Float32Array;
  b: Float32Array;
  c: Float32Array;
  kind: Uint8Array;
  constructor(public n: number, s: number) {
    seed = s;
    this.order = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [this.order[i], this.order[j]] = [this.order[j], this.order[i]];
    }
    this.color = new Float32Array(n * 3);
    this.a = new Float32Array(n); this.b = new Float32Array(n); this.c = new Float32Array(n);
    this.kind = new Uint8Array(n);
  }
  get left() {
    return this.n - this.k;
  }
  put(kind: number, a: number, b: number, c: number, color: string) {
    if (this.k >= this.n) return;
    const i = this.order[this.k++];
    this.kind[i] = kind; this.a[i] = a; this.b[i] = b; this.c[i] = c;
    tint.set(color).toArray(this.color, i * 3);
  }
  /** A tidy grid of about n places over w by h, passed as -1 to 1. */
  grid(n: number, w: number, h: number, each: (u: number, v: number, row: number, col: number) => void) {
    const cols = Math.max(2, Math.round(Math.sqrt((n * w) / h))), rows = Math.max(2, Math.floor(n / cols));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) each(((c + (r % 2) * 0.5 + 0.25) / cols) * 2 - 1, (r / (rows - 1)) * 2 - 1, r, c);
  }
}
const tint = new Color();

/** StudyFlow: an open book with a reader's head above it, turning its own pages. */
export function book(n: number): Shape {
  const d = new Deal(n, 21), W = 2.55, H = 1.62;
  const leaf = Math.round(n * 0.285);
  for (const side of [-1, 1])
    d.grid(leaf, W, H * 2, (u, v, r) => {
      const x = (u + 1) / 2;
      // ruled lines of writing on the left, a big tick on the right
      let c = PAPER;
      if (side < 0 && r % 3 === 1 && x > 0.14 && x < (r % 2 ? 0.86 : 0.66) && Math.abs(v) < 0.8) c = BLUE;
      if (side > 0) {
        const tx = x * 2 - 1, d1 = Math.abs(v + 0.42 + (tx + 0.18) * 1.15), d2 = Math.abs(v + 0.42 - (tx + 0.18) * 1.25);
        if ((tx < -0.16 && tx > -0.56 && d1 < 0.19) || (tx >= -0.2 && tx < 0.62 && d2 < 0.21)) c = GOLD;
      }
      d.put(0, side * x, v, 0, c);
    });
  const turning = Math.round(n * 0.13);
  d.grid(turning, W, H * 2, (u, v) => d.put(1, (u + 1) / 2, v, 0, SNOW));
  const head = Math.round(n * 0.1);
  for (let i = 0; i < head; i++) {
    const r = Math.sqrt((i + 0.5) / head), a = i * 2.39996;
    d.put(2, Math.cos(a) * r, Math.sin(a) * r, 0, GOLD);
  }
  // the cover shows as a pink line along the foot and up the sides
  while (d.left) {
    const k = rand();
    if (k < 0.72) d.put(3, rand() * 2 - 1, -1, 0, PINK);
    else d.put(3, rand() < 0.5 ? -1 : 1, rand() * 2 - 1, 0, PINK);
  }
  const bend = (x: number) => 0.46 * Math.sin(Math.min(1, x * 1.15) * Math.PI) * (1 - x * 0.35);
  return {
    color: d.color,
    at(i, t, o) {
      const a = d.a[i], b = d.b[i], x = Math.abs(a), s = Math.sign(a);
      o[3] = 1;
      switch (d.kind[i]) {
        case 0:
          o[0] = s * (0.07 + x * W); o[1] = b * H + bend(x) * 0.55 - 0.45; o[2] = bend(x) * 0.9;
          break;
        case 1: {
          const k = (t * 0.28) % 1, e = k < 0.75 ? k / 0.75 : 1, turn = Math.PI * e * e * (3 - 2 * e);
          const curl = Math.sin(turn) * 0.5 * Math.sin(x * Math.PI);
          o[0] = Math.cos(turn) * x * W - curl * 0.5; o[1] = b * H + bend(x) * 0.55 - 0.45 + curl * 0.3; o[2] = Math.sin(turn) * x * W * 0.9 + 0.14 + bend(x) * 0.9 * Math.abs(Math.cos(turn));
          break;
        }
        case 2:
          o[0] = a * 0.62; o[1] = 2.3 + b * 0.62 + Math.sin(t * 1.4) * 0.07; o[2] = 0.2 * (1 - a * a - b * b);
          break;
        default:
          o[0] = a * (W + 0.2); o[1] = b * (H + 0.16) + bend(x) * 0.55 - 0.45; o[2] = bend(x) * 0.9 - 0.2;
      }
    },
  };
}

/** One heartbeat along a line of length 1. */
function pulse(u: number) {
  const g = (c: number, w: number, h: number) => h * Math.exp(-(((u - c) / w) ** 2));
  return g(0.28, 0.045, 0.26) + g(0.43, 0.026, -0.5) + g(0.5, 0.034, 2.1) + g(0.575, 0.030, -1.0) + g(0.74, 0.060, 0.34);
}

/** Time Pilot Aid: a stopwatch, and a heartbeat that runs straight through it. */
export function stopwatch(n: number): Shape {
  const d = new Deal(n, 33), R = 1.95;
  const ring = Math.round(n * 0.24), dial = Math.round(n * 0.33), top = Math.round(n * 0.055);
  for (let i = 0; i < ring; i++) d.put(0, (i / ring) * Math.PI * 2 * 4, Math.floor(i % 4) / 3, 0, i % 4 === 3 ? PINK : RED);
  for (let i = 0; i < dial; i++) {
    const r = Math.sqrt((i + 0.5) / dial), a = i * 2.39996, tick = r > 0.82 && Math.abs(((a / (Math.PI / 6)) % 1) - 0.5) > 0.36;
    d.put(1, Math.cos(a) * r, Math.sin(a) * r, 0, tick ? INK : CREAM);
  }
  for (let i = 0; i < top; i++) {
    const cap = i % 2;
    d.put(2, cap ? rand() * 1.1 - 0.55 : rand() * 0.4 - 0.2, cap ? 0.5 + rand() * 0.26 : rand() * 0.5, 0, cap ? RED : CREAM);
  }
  const rest = d.left;
  for (let i = 0; i < rest; i++) d.put(3, i / rest, (i % 3) - 1, 0, i % 3 === 1 ? GOLD : RED);
  return {
    color: d.color,
    at(i, t, o) {
      const a = d.a[i], b = d.b[i];
      const beat = (t * 0.5) % 1, thump = Math.exp(-(((beat - 0.5) / 0.07) ** 2));
      o[3] = 1;
      switch (d.kind[i]) {
        case 0: {
          const r = R * (1.02 + b * 0.13) * (1 + thump * 0.07), w = a + t * 0.12;
          o[0] = Math.cos(w) * r; o[1] = Math.sin(w) * r - 0.2; o[2] = Math.sin(b * Math.PI) * 0.2;
          break;
        }
        case 1:
          o[0] = a * R * 0.93; o[1] = b * R * 0.93 - 0.2; o[2] = -0.14;
          break;
        case 2:
          o[0] = a; o[1] = R * 1.16 - 0.2 + b - thump * 0.14 + thump * R * 0.07; o[2] = 0;
          break;
        default: {
          // the line keeps its shape, jumps on the beat, and swells where the beat is passing
          const y = pulse(a) * (0.72 + thump * 0.42), pass = Math.exp(-(((a - beat) / 0.08) ** 2));
          o[0] = (a * 2 - 1) * 3.0; o[1] = y * 0.92 - 0.2 + b * 0.075; o[2] = 0.5 + Math.abs(y) * 0.2;
          o[3] = 1 + pass * 0.75;
        }
      }
    },
  };
}

// ten degrees to a letter, from the north pole down
const MAP = [
  '...........#####....................',
  '......#####.####...........#####....',
  '.###########.##.#..#################',
  '.....########....#.################.',
  '.....#######.....##############.#...',
  '......#####......#..#.########.##...',
  '.......##.......######.##.####......',
  '........##......#######..#.##.#.....',
  '..........###....######..#..###.....',
  '..........#####....###......#####...',
  '..........#####....####.......###...',
  '...........###.....###.......#####..',
  '..........###......##........#..##..',
  '..........##.......................#',
  '..........##........................',
  '....................................',
  '...#################################',
  '####################################',
];

/** Averra: the world, with a plane going round it and its route behind. */
export function globe(n: number): Shape {
  const d = new Deal(n, 45), R = 2.12, ORBIT = 2.95;
  const ball = Math.round(n * 0.71), plane = Math.round(n * 0.22);
  for (let i = 0; i < ball; i++) {
    const y = 1 - (2 * (i + 0.5)) / ball, lon = (i * 2.39996) % (Math.PI * 2);
    const lat = (Math.asin(y) * 180) / Math.PI;
    const land = MAP[Math.min(17, Math.floor((90 - lat) / 10))][Math.min(35, Math.floor((lon / (Math.PI * 2)) * 36))] === '#';
    d.put(0, lon, y, 0, land ? (Math.abs(lat) > 66 ? SNOW : LAND) : SEA);
  }
  for (let i = 0; i < plane; i++) {
    const k = i / plane;
    if (k < 0.34) d.put(1, rand() * 1.9 - 1.05, (rand() - 0.5) * 0.17, (rand() - 0.5) * 0.17, SNOW);
    else if (k < 0.8) {
      const w = rand() * 2 - 1, back = -Math.abs(w) * 0.5;
      d.put(1, back + rand() * 0.34 - 0.05, 0, w * 1.12, Math.abs(w) > 0.78 ? RED : SNOW);
    } else if (k < 0.9) {
      const w = rand() * 2 - 1;
      d.put(1, -0.95 - Math.abs(w) * 0.12 + rand() * 0.12, 0, w * 0.45, RED);
    } else {
      const h = rand();
      d.put(1, -0.85 - h * 0.26 + rand() * 0.1, h * 0.5, 0, RED);
    }
  }
  const rest = d.left;
  for (let i = 0; i < rest; i++) d.put(2, i / rest, 0, 0, GOLD);
  const tilt = 0.42, ct = Math.cos(tilt), st = Math.sin(tilt);
  const ring = (w: number, r: number, o: Float32Array) => {
    const x = Math.cos(w) * r, z = Math.sin(w) * r;
    o[0] = x * ct; o[1] = x * st - 0.02; o[2] = z;
  };
  return {
    color: d.color,
    at(i, t, o) {
      const a = d.a[i], b = d.b[i], c = d.c[i], w = -t * 0.62;
      if (d.kind[i] === 0) {
        const r = Math.sqrt(1 - b * b) * R, l = a - Math.PI + t * 0.3 - 1.1;
        o[0] = Math.sin(l) * r; o[1] = b * R; o[2] = Math.cos(l) * r;
        // the far side is small, so the near side reads
        o[3] = o[2] > -0.1 ? 1.36 : 0.4;
      } else if (d.kind[i] === 1) {
        ring(w, ORBIT, o);
        // along the way it is heading, up, and out along the wings
        const tx = Math.sin(w) * ct, ty = Math.sin(w) * st, tz = -Math.cos(w);
        const nx = -st, ny = ct, k = 1.12;
        const wx = ty * 0 - tz * ny, wy = tz * nx, wz = tx * ny - ty * nx;
        o[0] += (tx * a + nx * b + wx * c) * k; o[1] += (ty * a + ny * b + wy * c) * k; o[2] += (tz * a + wz * c) * k;
        o[3] = 0.95;
      } else {
        // dashes that thin out far behind the plane
        ring(w + 0.45 + a * 4.6, ORBIT, o);
        o[3] = 0.95 - a * 0.6;
      }
    },
  };
}
