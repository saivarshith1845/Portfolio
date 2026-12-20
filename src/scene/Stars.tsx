import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Group, Points, PointsMaterial, Vector3 } from 'three';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { milestones } from '../content';
import { pickHonour } from '../pick';
import { clamp, getUi, override, setUi, smooth, story } from '../story';
import { hoverIf } from './hover';
import { glow } from './paint';
import { PRIZE_RIGHT, STARS } from './places';
import { arc } from './strokes';

/**
 * The other hackathons, joined up out of the stars. The same stars make every
 * picture: choose another one and they let go, cross the sky and join again.
 */

const N = 30, LINES = 34;
interface Picture {
  stars: [number, number][];
  joins: number[][];
}

const pictures: Picture[] = [
  // an idea: a light bulb, for Smart India Hackathon
  {
    stars: [
      ...arc(0, 0.35, 0.86, 0.86, -50, 230, 9),
      [-0.36, -0.62], [0.36, -0.62], [-0.28, -0.9], [0.28, -0.9],
      [-0.34, 0.1], [-0.14, 0.5], [0, 0.18], [0.14, 0.5], [0.34, 0.1],
      [0, 1.45], [0, 1.76], [-1.0, 1.2], [-1.24, 1.42], [1.0, 1.2], [1.24, 1.42],
    ],
    joins: [[11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [10, 11, 13, 12, 10], [14, 15, 16, 17, 18], [19, 20], [21, 22], [23, 24]],
  },
  // a flame, for Ignitia
  {
    stars: [
      [0.05, 1.7], [0.3, 1.05], [0.68, 0.6], [0.95, -0.05], [0.84, -0.72], [0.4, -1.2], [-0.38, -1.2], [-0.84, -0.72], [-0.95, -0.02], [-0.74, 0.62], [-0.45, 0.28], [-0.2, 0.95],
      [0.04, 0.22], [0.42, -0.36], [0.3, -0.92], [-0.26, -0.92], [-0.4, -0.46], [-0.14, -0.24],
    ],
    joins: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0], [12, 13, 14, 15, 16, 17, 12]],
  },
  // a question that became a website, for Zignasa
  {
    stars: [
      [-1.4, 1.15], [1.4, 1.15], [1.4, -1.15], [-1.4, -1.15], [-1.4, 0.76], [1.4, 0.76], [-1.2, 0.955], [-1.0, 0.955], [-0.8, 0.955],
      [-0.36, 0.14], [-0.22, 0.4], [0.06, 0.48], [0.33, 0.33], [0.34, 0.05], [0.08, -0.2], [0.02, -0.5], [0.02, -0.82],
    ],
    joins: [[0, 1, 5, 2, 3, 4, 0], [4, 5], [9, 10, 11, 12, 13, 14, 15]],
  },
];
const tint = ['#ffd27a', '#ff9a62', '#9fd0ff'].map((h) => new Color(h));
const white = new Color('#ffffff');
const open = () => story.now > 5.56 && story.now < 5.76;
const UP = new Vector3(0, 1, 0), TOWARD = new Vector3(-PRIZE_RIGHT.z, 0, PRIZE_RIGHT.x);

export function Stars() {
  const group = useRef<Group>(null);
  const size = useThree((s) => s.size);
  const it = useMemo(() => {
    // stars a picture has no use for drift out round its edge
    const goals = pictures.map((p) => {
      const g = new Float32Array(N * 2);
      for (let i = 0; i < N; i++) {
        const a = i * 2.39996, r = 1.75 + ((i * 7) % 5) * 0.16;
        g.set(p.stars[i] ?? [Math.cos(a) * r * 1.15, Math.sin(a) * r * 0.95 + 0.1], i * 2);
      }
      return g;
    });
    const joins = pictures.map((p) => p.joins.flatMap((j) => j.slice(1).map((b, i) => [j[i], b])));
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute('color', new BufferAttribute(new Float32Array(N * 3), 3));
    const points = new Points(geo, new PointsMaterial({ size: 0.95, map: glow(), vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false, fog: false }));
    points.frustumCulled = false;
    const line = (width: number, opacity: number) => {
      const g = new LineSegmentsGeometry();
      g.setPositions(new Float32Array(LINES * 6));
      const m = new LineMaterial({ linewidth: width, transparent: true, opacity, depthWrite: false, blending: AdditiveBlending, toneMapped: false });
      const l = new LineSegments2(g, m);
      l.frustumCulled = false;
      return { l, m, g, opacity };
    };
    return {
      goals, joins, points, lines: [line(2.4, 0.95), line(11, 0.13)],
      p: new Float32Array(goals[0]), v: new Float32Array(N * 2), color: tint[0].clone(), shown: 0, drawn: 0, at: 0,
      ray: new Vector3(), dir: new Vector3(), c: new Color(),
    };
  }, []);

  useFrame(({ clock, camera }, delta) => {
    const s = story.now, t = clock.elapsedTime, dt = Math.min(delta, 0.04), g = group.current!;
    const there = smooth(5.5, 5.57, s) * (1 - smooth(5.745, 5.79, s));
    g.visible = there > 0.01;
    if (override.honour >= 0 && Math.abs(story.target - override.honourAt) > 0.03) override.honour = -1;
    if (s > 5.5 && s < 5.765) setUi({ honour: override.honour >= 0 && override.honour < 3 ? override.honour : clamp(Math.floor((s - 5.555) / 0.062), 0, 2) });
    if (!g.visible) {
      it.drawn = 0;
      return;
    }
    const want = Math.min(getUi().honour, milestones.length - 1);
    // let go of the old picture first, then travel, then join the new one
    if (want !== it.shown) {
      it.drawn = Math.max(0, it.drawn - dt * 5);
      if (it.drawn === 0) {
        it.shown = want;
        it.at = t;
      }
    } else if (t - it.at > 0.55 && there > 0.7) it.drawn = Math.min(1, it.drawn + dt / 1.25);
    it.color.lerp(tint[it.shown], 1 - Math.exp(-4 * dt));

    const scale = (story.mobile ? 1.5 : 2.15) * (0.9 + there * 0.1);
    g.position.copy(STARS);
    if (story.mobile) g.position.y += 0.5;
    // where the pointer falls on the picture: stars lean towards it
    it.dir.set(story.pointer.x, story.pointer.y, 0.5).unproject(camera).sub(camera.position).normalize();
    const reach = it.ray.copy(g.position).sub(camera.position).dot(TOWARD) / it.dir.dot(TOWARD);
    it.ray.copy(camera.position).addScaledVector(it.dir, reach).sub(g.position);
    const mx = it.ray.dot(PRIZE_RIGHT) / scale, my = it.ray.dot(UP) / scale, live = performance.now() - story.pointerAt < 4000;

    const pos = it.points.geometry.attributes.position as BufferAttribute, col = it.points.geometry.attributes.color as BufferAttribute;
    const goal = it.goals[it.shown], used = pictures[it.shown].stars.length;
    for (let i = 0; i < N; i++) {
      const j = i * 2;
      let gx = goal[j] + Math.sin(t * 0.9 + i * 1.7) * 0.012, gy = goal[j + 1] + Math.cos(t * 0.8 + i * 2.3) * 0.012;
      const dx = mx - gx, dy = my - gy, d = Math.hypot(dx, dy), pull = live ? Math.exp(-d * d * 4) * 0.3 : 0;
      gx += dx * pull;
      gy += dy * pull;
      const loose = t - it.at < 0.9, stiff = loose ? 26 : 90, drag = loose ? 8 : 9;
      it.v[j] += ((gx - it.p[j]) * stiff - it.v[j] * drag) * dt;
      it.v[j + 1] += ((gy - it.p[j + 1]) * stiff - it.v[j + 1] * drag) * dt;
      it.p[j] += it.v[j] * dt;
      it.p[j + 1] += it.v[j + 1] * dt;
      const x = it.p[j] * scale, y = it.p[j + 1] * scale;
      pos.setXYZ(i, PRIZE_RIGHT.x * x, y, PRIZE_RIGHT.z * x);
      const tw = (0.82 + 0.18 * Math.sin(t * (2 + (i % 5) * 0.6) + i * 4)) * there * (i < used ? 1.15 : 0.35) * (1 + pull * 2);
      it.c.copy(it.color).lerp(white, 0.45).multiplyScalar(tw);
      col.setXYZ(i, it.c.r, it.c.g, it.c.b);
    }
    pos.needsUpdate = col.needsUpdate = true;

    const joins = it.joins[it.shown];
    for (const { l, m, g: lg, opacity } of it.lines) {
      const buf = (lg.attributes.instanceStart as unknown as { data: { array: Float32Array; needsUpdate: boolean } }).data, arr = buf.array;
      for (let k = 0; k < LINES; k++) {
        const join = joins[k], f = join ? clamp(it.drawn * joins.length - k) : 0, o = k * 6;
        if (!join || f <= 0) {
          // parked far below the horizon
          arr.fill(0, o, o + 6);
          arr[o + 1] = arr[o + 4] = -500;
          continue;
        }
        const A = join[0] * 3, B = join[1] * 3, q = pos.array;
        for (let c = 0; c < 3; c++) {
          arr[o + c] = q[A + c];
          arr[o + 3 + c] = q[A + c] + (q[B + c] - q[A + c]) * f;
        }
      }
      buf.needsUpdate = true;
      m.color.copy(it.color);
      m.opacity = opacity * there;
      m.resolution.set(size.width, size.height);
      l.visible = it.drawn > 0;
    }
  });

  return (
    <group ref={group} visible={false}>
      <primitive object={it.lines[1].l} />
      <primitive object={it.lines[0].l} />
      <primitive object={it.points} />
      <mesh
        rotation={[0, -Math.atan2(PRIZE_RIGHT.z, PRIZE_RIGHT.x), 0]} visible={false}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (!open()) return;
          e.stopPropagation();
          pickHonour((getUi().honour + 1) % milestones.length);
        }}
        {...hoverIf(open)}
      >
        <planeGeometry args={[6.4, 6.4]} />
      </mesh>
    </group>
  );
}
