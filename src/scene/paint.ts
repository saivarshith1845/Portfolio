import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { marks } from '../logos';

/** Kite paper, painted lettering and plaster, all drawn on canvases at load. */

export const PINK = '#d81b60';
export const GREEN = '#1f7a4d';
export const TURMERIC = '#f2a900';
export const INK = '#1b1d27';
export const PAPER = '#f7f0e2';
const FONT = '"Anek Latin Variable", "Anek Latin", sans-serif';

type Ctx = CanvasRenderingContext2D;

function canvas(w: number, h: number, draw: (c: Ctx, w: number, h: number) => void) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  draw(el.getContext('2d')!, w, h);
  const t = new CanvasTexture(el);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

let seed = 1;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** Long fibres and faint creases, so the paper doesn't look like plastic. */
function fibres(c: Ctx, n: number) {
  seed = 11;
  for (let i = 0; i < 420; i++) {
    c.strokeStyle = rand() > 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(60,20,20,.05)';
    c.lineWidth = 0.6 + rand() * 1.2;
    const x = rand() * n, y = rand() * n, a = rand() * Math.PI, l = 10 + rand() * 46;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + rand() * 8, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    c.stroke();
  }
}

/** Every kite is a diamond inside a square canvas, with its points on the edges. */
function kite(size: number, base: string, draw: (c: Ctx, n: number) => void) {
  return canvas(size, size, (c, n) => {
    c.fillStyle = base;
    c.fillRect(0, 0, n, n);
    c.save();
    draw(c, n);
    c.restore();
    fibres(c, n);
  });
}

const disc = (c: Ctx, x: number, y: number, r: number, f: string) => {
  c.fillStyle = f;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};

function label(c: Ctx, text: string, x: number, y: number, size: number, color: string, max = 1e4) {
  c.fillStyle = color;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  let s = size;
  do {
    c.font = `800 ${s}px ${FONT}`;
    s *= 0.96;
  } while (c.measureText(text).width > max && s > 10);
  c.fillText(text, x, y);
}

export function heroKite() {
  return kite(512, PINK, (c, n) => {
    c.fillStyle = PAPER;
    c.beginPath();
    c.moveTo(0, n / 2); c.lineTo(n / 2, n); c.lineTo(n, n / 2); c.lineTo(n, n); c.lineTo(0, n);
    c.fill();
    disc(c, n / 2, n / 2, n * 0.175, TURMERIC);
    disc(c, n / 2, n / 2, n * 0.085, INK);
  });
}

export function skillKites() {
  const s = 512;
  return [
    // C: two halves
    kite(s, TURMERIC, (c, n) => {
      c.fillStyle = INK;
      c.fillRect(n / 2, 0, n / 2, n);
      disc(c, n / 2, n / 2, n * 0.2, PAPER);
      label(c, 'C', n / 2, n * 0.515, n * 0.3, INK);
    }),
    // Python: diagonal stripes
    kite(s, GREEN, (c, n) => {
      c.save();
      c.translate(n / 2, n / 2);
      c.rotate(Math.PI / 4);
      c.fillStyle = TURMERIC;
      for (let i = -3; i < 4; i += 2) c.fillRect(-n, i * n * 0.11, 2 * n, n * 0.055);
      c.restore();
      c.fillStyle = GREEN;
      c.fillRect(0, n * 0.405, n, n * 0.19);
      label(c, 'Python', n / 2, n * 0.515, n * 0.17, PAPER, n * 0.62);
    }),
    // Java: the moon
    kite(s, '#b5382a', (c, n) => {
      disc(c, n / 2, n * 0.43, n * 0.27, PAPER);
      disc(c, n / 2, n * 0.33, n * 0.23, '#b5382a');
      label(c, 'Java', n / 2, n * 0.80 - n * 0.05, n * 0.15, PAPER);
    }),
    // SQL: rows and columns
    kite(s, INK, (c, n) => {
      const k = n / 8;
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) {
        c.fillStyle = (i + j) % 4 === 1 ? PINK : PAPER;
        c.globalAlpha = 0.9;
        c.fillRect(i * k, j * k, k, k);
      }
      c.globalAlpha = 1;
      c.fillStyle = INK;
      c.fillRect(0, n * 0.375, n, n * 0.25);
      label(c, 'SQL', n / 2, n * 0.515, n * 0.2, PAPER);
    }),
    // JavaScript: a band across
    kite(s, PINK, (c, n) => {
      c.fillStyle = TURMERIC;
      c.fillRect(0, n * 0.38, n, n * 0.24);
      c.fillStyle = PAPER;
      c.beginPath(); c.moveTo(n * 0.5, 0); c.lineTo(n * 0.68, n * 0.18); c.lineTo(n * 0.32, n * 0.18); c.fill();
      c.beginPath(); c.moveTo(n * 0.5, n); c.lineTo(n * 0.68, n * 0.82); c.lineTo(n * 0.32, n * 0.82); c.fill();
      label(c, 'JavaScript', n / 2, n * 0.515, n * 0.14, INK, n * 0.68);
    }),
    // Data Structures: a small tree
    kite(s, '#2d5fa8', (c, n) => {
      const pts = [[0.5, 0.2], [0.35, 0.36], [0.65, 0.36]];
      c.strokeStyle = PAPER;
      c.lineWidth = n * 0.014;
      c.beginPath();
      for (const i of [1, 2]) { c.moveTo(pts[0][0] * n, pts[0][1] * n); c.lineTo(pts[i][0] * n, pts[i][1] * n); }
      c.stroke();
      pts.forEach(([x, y], i) => disc(c, x * n, y * n, n * 0.04, i ? TURMERIC : PAPER));
      label(c, 'Data', n / 2, n * 0.52, n * 0.15, PAPER);
      label(c, 'Structures', n / 2, n * 0.65, n * 0.1, PAPER, n * 0.5);
    }),
  ];
}

/** A project's mark, its name, and a band of its colour at the foot. */
function markKite(id: string, name: string, band: string) {
  const m = marks[id];
  return kite(1024, m.base, (c, n) => {
    // nested diamonds, the way paper kites are pieced together
    c.save();
    c.translate(n / 2, n / 2);
    c.rotate(Math.PI / 4);
    c.strokeStyle = m.accent;
    c.lineWidth = n * 0.02;
    c.strokeRect(-n * 0.318, -n * 0.318, n * 0.636, n * 0.636);
    c.restore();
    c.fillStyle = band;
    c.beginPath();
    c.moveTo(n * 0.5, n);
    c.lineTo(0, n * 0.5);
    c.lineTo(0, n * 0.5);
    c.lineTo(n * 0.155, n * 0.655);
    c.lineTo(n * 0.845, n * 0.655);
    c.lineTo(n, n * 0.5);
    c.fill();
    c.fillRect(n * 0.14, n * 0.655, n * 0.72, n * 0.4);
    const size = n * 0.47;
    c.save();
    c.translate(n / 2 - size / 2, n * 0.158);
    c.scale(size / 100, size / 100);
    c.lineCap = c.lineJoin = 'round';
    for (const s of m.shapes) {
      const p = new Path2D(s.d);
      if (s.fill) {
        c.fillStyle = s.fill;
        c.fill(p);
      }
      if (s.stroke) {
        c.strokeStyle = s.stroke;
        c.lineWidth = s.width ?? 4;
        c.stroke(p);
      }
    }
    c.restore();
    label(c, name, n / 2, n * 0.735, n * 0.115, m.text, n * 0.46);
  });
}

export const projectKites = () => [
  markKite('studyflow', 'StudyFlow', '#d81b60'),
  markKite('time-pilot-aid', 'Time Pilot Aid', '#cf2233'),
  markKite('averra', 'Averra', '#0a2f27'),
];

export function glow() {
  return canvas(128, 128, (c, n) => {
    const g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    g.addColorStop(0, 'rgba(255,255,255,.8)');
    g.addColorStop(0.35, 'rgba(255,255,255,.25)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, n, n);
  });
}

/** One side of a paper sky lantern, lit from inside. */
export function paperLantern(name: string, when: string, hue: string) {
  return canvas(512, 620, (c, w, h) => {
    c.fillStyle = hue;
    c.fillRect(0, 0, w, h);
    const g = c.createRadialGradient(w / 2, h * 0.62, 10, w / 2, h * 0.55, h * 0.62);
    g.addColorStop(0, 'rgba(255,250,225,.95)');
    g.addColorStop(0.5, 'rgba(255,240,200,.45)');
    g.addColorStop(1, 'rgba(120,20,30,.35)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(70,20,24,.75)';
    c.lineWidth = 16;
    c.strokeRect(0, 0, w, h);
    c.lineWidth = 4;
    c.strokeRect(26, 26, w - 52, h - 52);
    // break the name over lines, and size them to fit together
    const words = name.split(' ');
    const lines = words.length > 2 ? [words[0], words[1], words.slice(2).join(' ')] : words;
    c.font = `800 100px ${FONT}`;
    const size = Math.min(124, (100 * (w - 104)) / Math.max(...lines.map((l) => c.measureText(l).width)));
    const top = h * 0.45 - ((lines.length - 1) * size * 0.92) / 2;
    lines.forEach((l, i) => label(c, l, w / 2, top + i * size * 0.92, size, '#3a0f16'));
    label(c, when, w / 2, h * 0.85, 60, '#3a0f16', w - 120);
  });
}


/** Hand-painted wall lettering, the kind that covers Indian shopfronts. */
export function yearSign(big: string, small: string, ink: string, shade: string, done: boolean) {
  return canvas(1024, 768, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    const write = (t: string, y: number, size: number, weight: number) => {
      c.font = `${weight} ${size}px ${FONT}`;
      if (done) {
        c.fillStyle = shade;
        c.fillText(t, w / 2 + size * 0.035, y + size * 0.035);
        c.fillStyle = ink;
        c.fillText(t, w / 2, y);
      } else {
        // still a stencil: outlined, not filled in
        c.setLineDash([size * 0.06, size * 0.045]);
        c.strokeStyle = ink;
        c.lineWidth = Math.max(5, size * 0.014);
        c.strokeText(t, w / 2, y);
        c.setLineDash([]);
      }
    };
    write(big, h * 0.64, h * 0.62, 800);
    c.setLineDash([]);
    if (!done) {
      c.font = `700 ${h * 0.17}px ${FONT}`;
      c.fillStyle = ink;
      c.fillText(small, w / 2, h * 0.9);
    } else write(small, h * 0.9, h * 0.17, 700);
  });
}

/** Blotchy lime plaster, used at several scales on walls and floors. */
export function plaster(contrast = 1) {
  const t = canvas(512, 512, (c, n) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, n, n);
    seed = 5;
    for (let i = 0; i < 900; i++) {
      const x = rand() * n, y = rand() * n, r = 6 + rand() * 70;
      const dark = rand() > 0.45;
      for (const [dx, dy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) {
        const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        g.addColorStop(0, dark ? `rgba(112,94,78,${0.05 * contrast})` : `rgba(255,255,255,${0.12 * contrast})`);
        g.addColorStop(1, 'rgba(128,110,94,0)');
        c.fillStyle = g;
        c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      }
    }
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = `rgba(70,56,48,${0.05 + rand() * 0.1 * contrast})`;
      c.fillRect(rand() * n, rand() * n, 1 + rand() * 1.6, 1 + rand() * 1.6);
    }
    c.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      c.strokeStyle = `rgba(80,64,54,${0.16 * contrast})`;
      c.lineWidth = 0.8;
      let x = rand() * n, y = rand() * n;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 14; k++) c.lineTo((x += (rand() - 0.5) * 34), (y += rand() * 16));
      c.stroke();
    }
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}
