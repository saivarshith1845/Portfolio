import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { BufferGeometry, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Group, InstancedBufferAttribute, InstancedMesh, MeshLambertMaterial, Plane, Raycaster, Vector2, Vector3 } from 'three';
import { clamp, damp, lerp, smooth, story } from '../story';
import { Kite } from './Kite';
import { Thread } from './Thread';
import { TURMERIC, heroKite } from './paint';
import { lanternCurve, projectSpots } from './places';
import { book, globe, stopwatch } from './shapes';

/**
 * Every rooftop lets go of a kite. They rise together and build each project
 * in the sky, then break up and stream on to the next. Your own kite follows
 * the pointer, and the flock gets out of its way.
 */

const STEP = 0.28;
const start = (i: number) => 4.11 + i * STEP;
const SIZE = 0.2;
const FOOT = new Vector3(0.4, -8, 1);

export function kiteGeometry() {
  // four facets round a raised middle, and a tail
  const r: [number, number, number][] = [[0, 0.5, 0], [0.46, 0.04, -0.1], [0, -0.5, 0], [-0.46, 0.04, -0.1]], c: [number, number, number] = [0, 0.04, 0.07];
  const pos: number[] = [], col: number[] = [];
  for (let i = 0; i < 4; i++) {
    pos.push(...c, ...r[(i + 1) % 4], ...r[i]);
    const k = [1, 0.86, 0.8, 0.94][i];
    for (let j = 0; j < 3; j++) col.push(k, k, k);
  }
  pos.push(0, -0.46, 0, -0.13, -0.74, 0.01, 0.13, -0.74, 0.01);
  for (let j = 0; j < 3; j++) col.push(0.72, 0.72, 0.72);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

export function Flock({ count }: { count: number }) {
  const mesh = useRef<InstancedMesh>(null);
  const mine = useRef<Group>(null);
  const bridle = useRef(new Vector3());
  const camera = useThree((s) => s.camera);
  const myMap = useMemo(heroKite, []);
  const geo = useMemo(kiteGeometry, []);
  const mat = useMemo(() => {
    const m = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
    // paper glows a little with the sky behind it
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * 0.52;');
    };
    return m;
  }, []);

  const sim = useMemo(() => {
    const n = count;
    const r = new Float32Array(n * 4);
    for (let i = 0; i < r.length; i++) r[i] = Math.random();
    return {
      n, r, shapes: [book(n), stopwatch(n), globe(n)],
      p: new Float32Array(n * 3), v: new Float32Array(n * 3), c: new Float32Array(n * 3).fill(0.8), size: new Float32Array(n),
      live: false, loose: 0, spin: 0,
      me: new Vector3(), meV: new Vector3(), was: new Vector3(), goal: new Vector3(), mid: new Vector3(), end: new Vector3(),
      ray: new Raycaster(), plane: new Plane(), ndc: new Vector2(), away: new Vector3(), out: new Float32Array(4),
    };
  }, [count]);

  useEffect(() => {
    const m = mesh.current!;
    m.instanceColor = new InstancedBufferAttribute(sim.c, 3);
    m.instanceColor.setUsage(DynamicDrawUsage);
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    return () => document.documentElement.classList.remove('steer');
  }, [sim]);

  useFrame(({ clock }, delta) => {
    const m = mesh.current!, k = mine.current!, s = story.now, t = clock.elapsedTime, dt = Math.min(delta, 0.033);
    const on = s > 3.94 && s < 5.12;
    m.visible = on;
    const steer = s > 4.1 && s < 4.95;
    document.documentElement.classList.toggle('steer', steer);
    k.visible = steer;
    if (!on) {
      sim.live = false;
      return;
    }
    const { n, r, p, v, c, size, out } = sim;

    // which project, and how much of it is built
    const i0 = clamp(Math.floor((s - start(0)) / STEP), 0, 2), u = s - start(i0);
    const build = s < start(0) ? 0 : smooth(-0.005, 0.02, u) * (1 - smooth(STEP - 0.035, STEP - 0.01, u) * (i0 < 2 || s > 4.93 ? 1 : 0));
    const shape = sim.shapes[i0];
    // between two projects the flock is already leaning towards the next
    const next = projectSpots[Math.min(2, i0 + 1)], lead = smooth(STEP - 0.05, STEP, u);
    sim.mid.copy(projectSpots[i0]).lerp(next, lead);
    const scale = story.mobile ? (i0 === 2 ? 0.7 : 0.78) : 1;
    const rise = smooth(3.95, 4.09, s), leave = smooth(4.94, 5.08, s);

    if (!sim.live) {
      sim.live = true;
      for (let i = 0; i < n; i++) {
        const far = s < 4.3;
        p[i * 3] = sim.mid.x + (r[i * 4] - 0.55) * (far ? 46 : 16);
        p[i * 3 + 1] = far ? -2.5 + r[i * 4 + 1] * 3 : sim.mid.y + (r[i * 4 + 1] - 0.5) * 14;
        p[i * 3 + 2] = far ? -6 - r[i * 4 + 2] * 40 : sim.mid.z - 8 + r[i * 4 + 2] * 12;
        v[i * 3] = v[i * 3 + 1] = v[i * 3 + 2] = 0;
        size[i] = 0;
      }
      sim.me.copy(sim.mid).y -= 3;
    }

    // ------------------------------------------------ your kite
    sim.away.copy(camera.position).sub(sim.mid).normalize();
    sim.plane.setFromNormalAndCoplanarPoint(sim.away, sim.goal.copy(sim.mid).addScaledVector(sim.away, 0.7));
    const idle = performance.now() - story.pointerAt > 5000;
    if (idle) {
      // nobody at the string: it circles wide, and now and then cuts straight through
      const a = t * 0.55, through = Math.exp(-((((t % 13) - 9) / 0.9) ** 2)), rad = 1 - through * 0.95;
      sim.goal.copy(sim.mid).add(sim.was.set(Math.cos(a) * 3.7 * rad * scale, Math.sin(a) * 3.1 * rad * scale + 0.3, 0.8));
    } else {
      sim.ray.setFromCamera(sim.ndc.set(story.pointer.x, story.pointer.y), camera);
      if (!sim.ray.ray.intersectPlane(sim.plane, sim.goal)) sim.goal.copy(sim.mid);
      // the words keep their own space
      sim.goal.sub(sim.mid).clampLength(0, 4.1 * scale).add(sim.mid);
    }
    sim.was.copy(sim.me);
    sim.me.set(damp(sim.me.x, sim.goal.x, idle ? 2 : 11, dt), damp(sim.me.y, sim.goal.y, idle ? 2 : 11, dt), damp(sim.me.z, sim.goal.z, idle ? 2 : 11, dt));
    if (dt > 0) sim.meV.lerp(sim.was.sub(sim.me).multiplyScalar(-1 / dt), 1 - Math.exp(-9 * dt));
    k.position.copy(sim.me);
    k.scale.setScalar(0.74 * scale * smooth(4.1, 4.14, s) * (1 - smooth(4.91, 4.95, s)));
    k.rotation.set(-0.2 + clamp(sim.meV.y * 0.03, -0.5, 0.5), 0.1, clamp(-sim.meV.x * 0.07, -1.1, 1.1) + Math.sin(t * 2) * 0.05);
    k.updateMatrixWorld();
    bridle.current.set(0, 0.08, 0.02).applyMatrix4(k.matrixWorld);

    // a press, here or on the button, sends them all flying
    if (story.burst) {
      const from = story.burst === 'here' && !idle ? sim.me : sim.mid;
      story.burst = '';
      sim.loose = 1;
      for (let i = 0; i < n; i++) {
        const x = p[i * 3] - from.x, y = p[i * 3 + 1] - from.y, z = p[i * 3 + 2] - from.z + (r[i * 4 + 2] - 0.4) * 2, d = Math.hypot(x, y, z) + 0.3;
        const f = (7 + r[i * 4 + 1] * 15) / (0.6 + d * 0.3) / d;
        v[i * 3] += x * f; v[i * 3 + 1] += y * f + 2; v[i * 3 + 2] += z * f;
      }
    }
    sim.loose = Math.max(0, sim.loose - dt / 1.5);
    const grip = (1 - sim.loose) ** 2;

    // ------------------------------------------------ everybody else
    const reach = 1.15 * scale, arr = m.instanceMatrix.array as Float32Array;
    const mvx = clamp(sim.meV.x, -14, 14), mvy = clamp(sim.meV.y, -14, 14);
    const shown = sim.live && s >= start(0) - 0.005;
    const cs = Math.cos(Math.sin(t * 0.35) * 0.28 + story.pointer.x * 0.12), sn = Math.sin(Math.sin(t * 0.35) * 0.28 + story.pointer.x * 0.12);
    for (let i = 0; i < n; i++) {
      const j = i * 3, a = r[i * 4], b = r[i * 4 + 1], e = r[i * 4 + 2], h = r[i * 4 + 3];
      let gx, gy, gz, gs = 1;
      // the loose flock: a slow wheel of birds
      const w = t * (0.8 + a * 0.6) + b * 6.283, rad = 1.6 + 3.6 * e;
      const fx = sim.mid.x + Math.cos(w) * rad, fy = sim.mid.y + Math.sin(w * 1.3 + h * 6) * (1.2 + a) + Math.sin(w) * 1.2, fz = sim.mid.z + Math.sin(w) * rad * 0.7 - 1;
      if (build > 0) {
        shape.at(i, t, out);
        const x = out[0] * scale, z = out[2] * scale;
        gx = sim.mid.x + x * cs + z * sn; gy = sim.mid.y + out[1] * scale; gz = sim.mid.z - x * sn + z * cs;
        gs = out[3] * (story.mobile ? 1.02 : 1);
        if (build < 1) { gx = lerp(fx, gx, build); gy = lerp(fy, gy, build); gz = lerp(fz, gz, build); }
      } else { gx = fx; gy = fy; gz = fz; }
      if (rise < 1) {
        // up off the rooftops, each in its own time
        const q = smooth(a * 0.5, a * 0.5 + 0.5, rise);
        gy = lerp(-2 + e * 4, gy, q);
        gx = lerp(sim.mid.x + (a - 0.55) * 46, gx, q * q);
        gz = lerp(-6 - e * 40, gz, q * q);
      }
      if (leave > 0) {
        lanternCurve.getPoint(0.02 + a * 0.25, sim.end);
        gx = lerp(gx, sim.end.x + (b - 0.5) * 9, leave); gy = lerp(gy, sim.end.y + (e - 0.3) * 8, leave); gz = lerp(gz, sim.end.z + (h - 0.5) * 8, leave);
      }

      // spring towards the place, with a swirl while it is still far off
      const dx = gx - p[j], dy = gy - p[j + 1], dz = gz - p[j + 2], far = Math.min(1, (dx * dx + dy * dy + dz * dz) / 9);
      const stiff = lerp(64 + h * 46, 9 + h * 12, far) * grip, drag = lerp(13.5, 4.6, far) * (0.12 + 0.88 * grip);
      const sw = far * 22;
      let ax = dx * stiff - v[j] * drag + Math.sin(p[j + 1] * 0.8 + t * 1.7 + a * 2) * sw;
      let ay = dy * stiff - v[j + 1] * drag + Math.cos(p[j] * 0.7 + t * 1.3 + b * 2) * sw - sim.loose * 5;
      let az = dz * stiff - v[j + 2] * drag + Math.sin(p[j] * 0.6 - t + e * 3) * sw;

      if (steer) {
        const ox = p[j] - sim.me.x, oy = p[j + 1] - sim.me.y, oz = (p[j + 2] - sim.me.z) * 0.45, d2 = ox * ox + oy * oy + oz * oz;
        if (d2 < reach * reach) {
          const d = Math.sqrt(d2) + 0.05, f = (1 - d / reach) * 330;
          ax += (ox / d) * f + mvx * 13; ay += (oy / d) * f + mvy * 13; az += (b - 0.35) * f * 0.8;
        }
      }
      v[j] += ax * dt; v[j + 1] += ay * dt; v[j + 2] += az * dt;
      const sp = Math.hypot(v[j], v[j + 1], v[j + 2]);
      if (sp > 26) { const q = 26 / sp; v[j] *= q; v[j + 1] *= q; v[j + 2] *= q; }
      p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt;

      // face the viewer, lean into the turn, flutter
      const rz = clamp(-v[j] * 0.10, -1.5, 1.5) + Math.sin(t * 3 + a * 20) * 0.09, ry = clamp(v[j] * 0.05, -0.7, 0.7) + Math.sin(t * 2.3 + b * 20) * 0.30, rx = clamp(v[j + 1] * 0.05, -0.8, 0.8) + Math.sin(t * 2.7 + e * 20) * 0.22;
      size[i] = damp(size[i], gs * (1 - leave) * rise, 6, dt);
      const z = size[i] * SIZE * (0.92 + h * 0.2);
      const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), szz = Math.sin(rz), o = i * 16;
      arr[o] = cy * cz * z; arr[o + 1] = (cx * szz + sx * sy * cz) * z; arr[o + 2] = (sx * szz - cx * sy * cz) * z; arr[o + 3] = 0;
      arr[o + 4] = -cy * szz * z; arr[o + 5] = (cx * cz - sx * sy * szz) * z; arr[o + 6] = (sx * cz + cx * sy * szz) * z; arr[o + 7] = 0;
      arr[o + 8] = sy * z; arr[o + 9] = -sx * cy * z; arr[o + 10] = cx * cy * z; arr[o + 11] = 0;
      arr[o + 12] = p[j]; arr[o + 13] = p[j + 1]; arr[o + 14] = p[j + 2]; arr[o + 15] = 1;

      const g = shown ? shape.color : sim.shapes[0].color, f = 1 - Math.exp(-(2.5 + h * 4) * dt);
      c[j] += (g[j] - c[j]) * f; c[j + 1] += (g[j + 1] - c[j + 1]) * f; c[j + 2] += (g[j + 2] - c[j + 2]) * f;
    }
    m.instanceMatrix.needsUpdate = true;
    m.instanceColor!.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh ref={mesh} args={[geo, mat, count]} frustumCulled={false} visible={false} />
      <Kite ref={mine} map={myMap} tail={TURMERIC} glow={0.5} visible={false} />
      {/* your string, coming up from the rooftops below */}
      <Thread
        sag={0.08} width={1.6} points={40} fade={() => smooth(4.1, 4.15, story.now) * (1 - smooth(4.88, 4.94, story.now))}
        ends={(a, b) => {
          if (!mine.current?.visible) return false;
          b.copy(bridle.current);
          a.copy(sim.mid).add(FOOT);
        }}
      />
      {/* a press anywhere in the sky scatters them */}
      {projectSpots.map((c, i) => (
        <mesh
          key={i} position={[c.x, c.y, c.z + 0.6]} visible={false}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            if (story.now < start(i) || story.now > start(i) + STEP) return;
            e.stopPropagation();
            story.burst = 'here';
          }}
        >
          <planeGeometry args={[12, 10]} />
        </mesh>
      ))}
    </>
  );
}
