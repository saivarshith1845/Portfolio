import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Color, DoubleSide, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, MeshBasicMaterial, type PerspectiveCamera, Vector3 } from 'three';
import { drawWords } from '../print';
import { clamp, damp, lerp, smooth, story } from '../story';
import { characterState } from './Character';
import { kiteGeometry } from './Flock';

/**
 * The second half of the launch. Kites go up from every roof in the city,
 * write his name across the sky, then carry it down and set it exactly where
 * the headline belongs. The headline takes over and they fly off.
 *
 * Positions are kept in page pixels from the middle of the window, with a
 * depth, so the last shape lines up with the real words on any screen.
 */

const D = 3; // metres from the camera to the plane the name is written on
const PINKS = ['#d81b60', '#e0246a', '#c4155a', '#f2a900', '#d81b60', '#ef3b7d'].map((h) => new Color(h));
const INK = new Color('#0c0d14');

interface Name {
  n: number;
  /** Where each kite goes: in the headline, and in the sky. */
  home: Float32Array;
  big: Float32Array;
  gap: number;
  scale: number;
}

/** Spreads the kites evenly over the ink of the headline. */
function measure(n: number): Name | null {
  const spans = [...document.querySelectorAll('.hero h1 span')];
  if (!spans.length) return null;
  const W = innerWidth, H = innerHeight;
  const words = spans.map((el) => {
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const c = cv.getContext('2d', { willReadFrequently: true })!;
    drawWords(c, el, '#000');
    const range = document.createRange();
    range.selectNodeContents(el);
    return { px: c.getImageData(0, 0, W, H).data, r: range.getBoundingClientRect() };
  });
  let area = 0;
  for (const w of words) for (let i = 3; i < w.px.length; i += 4) if (w.px[i] > 127) area++;
  if (!area) return null;
  const gap = Math.sqrt(area / n);

  const tall = W / H < 1, em = words[0].r.height;
  const widths = words.map((w) => w.r.width), total = tall ? Math.max(...widths) : widths.reduce((a, b) => a + b) + em * 0.2;
  const scale = Math.min((W * (tall ? 0.88 : 0.84)) / total, (H * 0.42) / em);
  const pts: number[][] = [];
  let pen = -total / 2;
  words.forEach((w, k) => {
    const ox = tall ? -w.r.width / 2 : pen, oy = tall ? (k - 0.5) * em * 0.72 : 0;
    pen += w.r.width + em * 0.2;
    let row = 0;
    for (let y = Math.max(0, w.r.top); y < Math.min(H, w.r.bottom); y += gap * 0.9, row++)
      for (let x = Math.max(0, w.r.left - gap) + (row % 2) * gap * 0.55; x < Math.min(W, w.r.right + gap); x += gap * 1.1) {
        if (w.px[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] < 128) continue;
        const bx = (ox + x - w.r.left) * scale, by = -(oy + y - (w.r.top + w.r.bottom) / 2) * scale + H * (tall ? 0.1 : 0.08);
        pts.push([x - W / 2, H / 2 - y, bx, by]);
      }
  });
  // deal them out at random, so the name fills in everywhere at once
  for (let i = pts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pts[i], pts[j]] = [pts[j], pts[i]];
  }
  const home = new Float32Array(n * 2), big = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const p = pts[i % pts.length];
    home.set([p[0], p[1]], i * 2);
    big.set([p[2], p[3]], i * 2);
  }
  return { n, home, big, gap, scale };
}

export function Herald({ count }: { count: number }) {
  const mesh = useRef<InstancedMesh>(null);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const geo = useMemo(kiteGeometry, []);
  const mat = useMemo(() => new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, toneMapped: false, fog: false }), []);
  const sim = useMemo(() => {
    const r = new Float32Array(count * 4);
    for (let i = 0; i < r.length; i++) r[i] = Math.random();
    return { r, p: new Float32Array(count * 3), v: new Float32Array(count * 3), size: new Float32Array(count), name: null as Name | null, live: false, o: new Vector3(), x: new Vector3(), y: new Vector3(), kite: new Vector3(), c: new Color() };
  }, [count]);

  useEffect(() => {
    const m = mesh.current!;
    m.instanceColor = new InstancedBufferAttribute(new Float32Array(count * 3), 3);
    m.instanceColor.setUsage(DynamicDrawUsage);
    m.instanceMatrix.setUsage(DynamicDrawUsage);
  }, [count]);

  useFrame(({ clock }, delta) => {
    const m = mesh.current!, k = story.name;
    const on = k > 0 && k < 1 && story.now < 0.9;
    m.visible = on;
    if (!on) {
      sim.live = false;
      return;
    }
    const { r, p, v, size } = sim, W = innerWidth, H = innerHeight, t = clock.elapsedTime, dt = Math.min(delta, 0.033);
    if (!sim.live) {
      sim.live = true;
      sim.name = measure(count);
      for (let i = 0; i < count; i++) {
        // the roofs, all the way back to the horizon
        const e = r[i * 4 + 2];
        p[i * 3] = (r[i * 4] - 0.5) * W * 1.25;
        p[i * 3 + 1] = -H * (0.17 + 0.2 * (1 - e));
        p[i * 3 + 2] = 4 + e * 12;
        v[i * 3] = v[i * 3 + 1] = v[i * 3 + 2] = 0;
        size[i] = 0;
      }
    }
    const N = sim.name;
    if (!N) return void (m.visible = false);

    // page pixels to metres on the plane, whatever the lens is doing
    const unproject = (x: number, y: number, o: Vector3) => {
      o.set(x, y, 0.5).applyMatrix4(camera.projectionMatrixInverse);
      return o.multiplyScalar(-D / o.z);
    };
    unproject(0, 0, sim.o); unproject(1, 0, sim.x).sub(sim.o); unproject(0, 1, sim.y).sub(sim.o);
    const kx = sim.x.x / (W / 2), ky = sim.y.y / (H / 2);
    sim.kite.copy(characterState.kite).project(camera);
    const fx = (sim.kite.x * W) / 2, fy = (sim.kite.y * H) / 2;
    const px = (story.pointer.x * W) / 2, py = (story.pointer.y * H) / 2, push = k > 0.2 && k < 0.6 && performance.now() - story.pointerAt < 1500 ? Math.min(W, H) * 0.11 : 0;

    const arr = m.instanceMatrix.array as Float32Array, col = m.instanceColor!.array as Float32Array;
    const settle = smooth(0.62, 0.76, k);
    for (let i = 0; i < count; i++) {
      const j = i * 3, a = r[i * 4], b = r[i * 4 + 1], e = r[i * 4 + 2], h = r[i * 4 + 3];
      const hx = N.home[i * 2], hy = N.home[i * 2 + 1], bx = N.big[i * 2], by = N.big[i * 2 + 1];
      const along = clamp(bx / W + 0.5);
      // up off the roofs in a long turning climb, and into the letters
      const up = smooth(a * 0.11, a * 0.11 + 0.17, k), w = t * 2.1 + b * 6.283, loose = (1 - up) * Math.min(1, k * 16);
      let gx = bx + Math.cos(w) * W * 0.3 * loose, gy = lerp(H * (0.1 + 0.25 * e), by, up) + Math.sin(w) * H * 0.2 * loose, gz = lerp(5 + e * 2, 1, up), gs = N.gap * N.scale * 1.75;
      // a gust runs through the name while it hangs there
      gy += Math.sin(t * 3.2 - bx * 0.009) * H * 0.009;
      // then down, first letter first, onto the page
      const down = smooth(0.53 + along * 0.07, 0.66 + along * 0.07, k);
      gx = lerp(gx, hx, down); gy = lerp(gy, hy, down) + Math.sin(down * Math.PI) * H * 0.05; gs = lerp(gs, N.gap * 1.75, down);
      // and away after his kite
      const off = smooth(0.78 + h * 0.1, 0.9 + h * 0.1, k);
      if (off > 0) {
        const s2 = Math.sin(off * Math.PI);
        gx = lerp(gx, fx + (a - 0.5) * 60, off) + s2 * (a - 0.5) * W * 0.3; gy = lerp(gy, fy, off) + s2 * H * (0.1 + b * 0.2); gz = lerp(1, 4, off); gs *= 1 + s2 * 0.8 - off * off;
      }
      const far = clamp(Math.hypot(gx - p[j], gy - p[j + 1]) / (H * 0.3)), stiff = lerp(120, 34, far), drag = lerp(20, 8.5, far);
      let ax = (gx - p[j]) * stiff - v[j] * drag, ay = (gy - p[j + 1]) * stiff - v[j + 1] * drag;
      if (push) {
        const dx = p[j] - px, dy = p[j + 1] - py, d = Math.hypot(dx, dy);
        if (d < push) { const f = ((1 - d / push) * H * 22) / (d + 1); ax += dx * f; ay += dy * f; }
      }
      v[j] += ax * dt; v[j + 1] += ay * dt;
      p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] = damp(p[j + 2], gz, 4.5, dt);
      size[i] = damp(size[i], k > a * 0.08 ? Math.max(0, gs) : 0, 8, dt);

      // settled kites face the reader squarely, so the edge of each letter is clean
      const z = p[j + 2], free = clamp(Math.hypot(v[j], v[j + 1]) / (H * 0.5)), calm = 1 - settle * (1 - off);
      const rz = clamp((-v[j] / W) * 2.4, -1.5, 1.5) + Math.sin(t * 4 + a * 20) * 0.12 * calm, ry = Math.sin(t * 3.4 + b * 20) * (0.28 * calm + free * 0.5);
      const s = size[i] * kx * z ** 0.45, cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz), o = i * 16;
      arr[o] = cy * cz * s; arr[o + 1] = sz * s; arr[o + 2] = -sy * cz * s; arr[o + 3] = 0;
      arr[o + 4] = -cy * sz * s; arr[o + 5] = cz * s; arr[o + 6] = sy * sz * s; arr[o + 7] = 0;
      arr[o + 8] = sy * s; arr[o + 9] = 0; arr[o + 10] = cy * s; arr[o + 11] = 0;
      arr[o + 12] = (sim.o.x + p[j] * kx) * z; arr[o + 13] = (sim.o.y + p[j + 1] * ky) * z; arr[o + 14] = -D * z + h * 0.02; arr[o + 15] = 1;

      const c = PINKS[i % PINKS.length], ink = smooth(0.2, 1, down) * (1 - off);
      col[j] = lerp(c.r, INK.r, ink); col[j + 1] = lerp(c.g, INK.g, ink); col[j + 2] = lerp(c.b, INK.b, ink);
    }
    m.instanceMatrix.needsUpdate = true;
    m.instanceColor!.needsUpdate = true;
    camera.updateMatrixWorld();
    m.matrixWorld.copy(camera.matrixWorld);
  });

  return <instancedMesh ref={mesh} args={[geo, mat, count]} frustumCulled={false} visible={false} matrixAutoUpdate={false} matrixWorldAutoUpdate={false} renderOrder={10} />;
}
