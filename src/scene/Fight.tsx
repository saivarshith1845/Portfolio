import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, type Group, type PerspectiveCamera, Plane, Points, PointsMaterial, Raycaster, Vector2, Vector3 } from 'three';
import { endFight } from '../play';
import { clamp, damp, getUi, lerp, setUi, story } from '../story';
import { characterState } from './Character';
import { Kite } from './Kite';
import { Thread } from './Thread';
import { glow, rivalKites } from './paint';

/**
 * A kite fight, the way it is played from rooftops every January: sweep your
 * kite across another string and it is cut. Everything happens on one upright
 * plane behind the parapet, so it can be judged by eye.
 */

export const PLANE_Z = -6;
const FOOT = -3.4; // where the other strings start, down among the houses

interface Rival {
  x: number; y: number; foot: number;
  seed: number; speed: number;
  state: 'up' | 'cut' | 'wait';
  age: number; vx: number; vy: number; spin: number; rot: number; map: number;
}

const SPARKS = 160;

export function Fight() {
  const map = useMemo(rivalKites, []);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const groups = useRef<(Group | null)[]>([]);
  const st = useMemo(() => ({
    rivals: map.map((_, i): Rival => ({ x: 0, y: -9, foot: 0, seed: i * 7.3, speed: 1, state: 'wait', age: -i * 0.35, vx: 0, vy: 0, spin: 0, rot: 0, map: i })),
    on: false, left: 0, cut: 0, chain: 0, chainAt: -9, was: new Vector2(), next: 0,
    ray: new Raycaster(), plane: new Plane(new Vector3(0, 0, 1), -PLANE_Z), hit: new Vector3(), ndc: new Vector2(),
    v: new Float32Array(SPARKS * 3), life: new Float32Array(SPARKS),
  }), [map]);

  const sparks = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(SPARKS * 3).fill(-99), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(SPARKS * 3), 3));
    const p = new Points(g, new PointsMaterial({ map: glow(), size: 0.34, vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }));
    p.frustumCulled = false;
    return p;
  }, []);

  const spark = (x: number, y: number, hue: string) => {
    const pos = sparks.geometry.attributes.position as BufferAttribute, col = sparks.geometry.attributes.color as BufferAttribute;
    for (let i = 0; i < 26; i++) {
      const k = st.next = (st.next + 1) % SPARKS, a = Math.random() * 6.283, f = 1 + Math.random() * 5;
      pos.setXYZ(k, x, y, PLANE_Z + 0.2);
      st.v.set([Math.cos(a) * f, Math.sin(a) * f + 1.2, Math.random() * 2], k * 3);
      tint.set(i % 2 ? '#ffd070' : hue);
      col.setXYZ(k, tint.r, tint.g, tint.b);
      st.life[k] = 0.5 + Math.random() * 0.4;
    }
  };

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.04), t = clock.elapsedTime, ui = getUi();
    const live = ui.game === 'on';
    story.fight = damp(story.fight, ui.game === 'off' ? 0 : 1, 2.6, dt);
    if (story.fight < 0.002 && ui.game === 'off') story.fight = 0;
    const show = story.fight > 0;
    sparks.visible = show;

    // how much sky there is to fly in
    const depth = camera.position.z - PLANE_Z, high = Math.tan((camera.fov * Math.PI) / 360) * depth, wide = high * camera.aspect;
    const crowd = wide < 6 ? 5 : st.rivals.length, size = wide < 6 ? 1.15 : 1.55;

    if (live && !st.on) {
      st.on = true;
      st.left = 40;
      st.cut = st.chain = 0;
      st.rivals.forEach((r, i) => ((r.state = 'wait'), (r.age = -0.6 - i * 0.28)));
      st.was.set(characterState.kite.x, characterState.kite.y);
    }
    if (!live) st.on = false;

    if (show) {
      // steer with the pointer, or with the arrow keys
      const keys = story.keys;
      if (keys.x || keys.y) {
        story.pointer.x = clamp(story.pointer.x + keys.x * dt * 1.7, -0.96, 0.96);
        story.pointer.y = clamp(story.pointer.y + keys.y * dt * 1.9, -0.75, 0.94);
      }
      st.ray.setFromCamera(st.ndc.set(story.pointer.x, story.pointer.y), camera);
      if (st.ray.ray.intersectPlane(st.plane, st.hit)) {
        story.steer.x = st.hit.x;
        story.steer.y = Math.max(0.9, st.hit.y);
      }
    }

    if (live) {
      st.left -= dt;
      const s = Math.max(0, Math.ceil(st.left));
      if (s !== ui.time) setUi({ time: s });
      if (st.left <= 0) endFight(st.cut);
    }

    // ------------------------------------------------ the others
    const me = characterState.kite, harder = live ? 1 + (40 - st.left) / 55 : 1;
    st.rivals.forEach((r, i) => {
      const g = groups.current[i]!;
      g.visible = show && i < crowd && r.state !== 'wait' && (ui.game !== 'off' || story.fight > 0.5);
      if (!show || i >= crowd) return;
      r.age += dt;
      if (r.state === 'wait') {
        if (r.age < 0 || !live) return;
        r.state = 'up';
        r.age = 0;
        r.seed += 13.7;
        r.speed = 0.75 + Math.random() * 0.5;
        r.foot = (Math.random() * 2 - 1) * wide * 0.95;
        r.x = r.foot;
        r.y = FOOT;
        r.rot = 0;
      }
      if (r.state === 'up') {
        const q = t * 0.5 * r.speed * harder + r.seed;
        const gx = Math.sin(q) * wide * 0.5 + Math.sin(q * 2.3 + i) * wide * 0.2 + r.foot * 0.22;
        const gy = camera.position.y + 2.7 + high * (0.12 + 0.42 * Math.sin(q * 1.31 + i * 2));
        const px = r.x;
        r.x = damp(r.x, clamp(gx, -wide * 0.9, wide * 0.9), 1.5, dt);
        r.y = damp(r.y, Math.max(2.2, gy), r.age < 2 ? 1.6 : 1.2, dt);
        r.vx = damp(r.vx, (r.x - px) / Math.max(dt, 0.004), 6, dt);
        r.rot = clamp(-r.vx * 0.16, -0.9, 0.9) + Math.sin(t * 1.6 + r.seed) * 0.08;
        if (live && r.age > 0.8 && sweeps(st.was.x, st.was.y, me.x, me.y, r.x, r.y - 0.45 * size, r.foot, FOOT)) {
          r.state = 'cut';
          r.age = 0;
          r.vx = (me.x - st.was.x) / Math.max(dt, 0.004) * 0.12 + 1.6;
          r.vy = 2.2;
          r.spin = (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 3);
          st.cut++;
          st.chain = t - st.chainAt < 1.5 ? st.chain + 1 : 1;
          st.chainAt = t;
          setUi({ cut: st.cut, shout: st.chain > 1 ? `${st.chain} in a row!` : 'Cut!', shouts: ui.shouts + 1 });
          story.shake = 1;
          // the spark jumps where the two lines met
          const k = clamp((me.y - FOOT) / Math.max(0.1, r.y - FOOT));
          spark(lerp(r.foot, r.x, k), me.y, map[r.map].tail);
        }
      } else if (r.state === 'cut') {
        // nothing holds it now: it tumbles away down the wind
        r.vy -= 3.4 * dt;
        r.vy = Math.max(r.vy, -2.6);
        r.vx = damp(r.vx, 2.6, 0.8, dt);
        r.x += (r.vx + Math.sin(r.age * 4) * 1.8) * dt;
        r.y += r.vy * dt;
        r.rot += r.spin * dt * (0.6 + 0.4 * Math.sin(r.age * 5));
        if (r.y < FOOT || r.age > 4) {
          r.state = 'wait';
          r.age = -0.1 - Math.random() * 0.7;
        }
      }
      g.position.set(r.x, r.y, PLANE_Z - 0.15 - i * 0.02);
      g.rotation.set(-0.2 + (r.state === 'cut' ? Math.sin(r.age * 6) * 0.7 : 0), 0.1, r.rot);
      g.scale.setScalar(size * (r.state === 'up' ? clamp(r.age * 2, 0.3, 1) : 1) * (ui.game === 'off' ? story.fight : 1));
    });
    st.was.set(me.x, me.y);

    if (show) {
      const pos = sparks.geometry.attributes.position as BufferAttribute, col = sparks.geometry.attributes.color as BufferAttribute;
      for (let k = 0; k < SPARKS; k++) {
        if (st.life[k] <= 0) continue;
        st.life[k] -= dt;
        st.v[k * 3 + 1] -= 7 * dt;
        pos.setXYZ(k, pos.getX(k) + st.v[k * 3] * dt, pos.getY(k) + st.v[k * 3 + 1] * dt, pos.getZ(k) + st.v[k * 3 + 2] * dt);
        const f = Math.exp(-3 * dt);
        col.setXYZ(k, col.getX(k) * f, col.getY(k) * f, col.getZ(k) * f);
        if (st.life[k] <= 0) pos.setXYZ(k, 0, -99, 0);
      }
      pos.needsUpdate = col.needsUpdate = true;
    }
  });

  return (
    <>
      <primitive object={sparks} />
      {map.map((m, i) => (
        <group key={i}>
          <Kite ref={(g: Group | null) => void (groups.current[i] = g)} map={m.map} tail={m.tail} glow={0.36} visible={false} />
          <Thread
            sag={0.02} width={1.7} points={16} color="#fffdf5"
            ends={(a, b) => {
              const r = st.rivals[i], g = groups.current[i];
              if (!g?.visible) return false;
              b.set(r.x, r.y + 0.1, PLANE_Z - 0.15);
              if (r.state === 'cut') a.set(r.x - 0.5 - r.age * 0.4, r.y - 2.2 + Math.sin(r.age * 5) * 0.4, PLANE_Z - 0.15);
              else a.set(r.foot, FOOT, PLANE_Z - 0.15);
            }}
          />
        </group>
      ))}
    </>
  );
}
const tint = new Color();

/** Did the kite, going from a to b, pass through or brush the line c to d? */
function sweeps(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number) {
  if (Math.hypot(bx - ax, by - ay) > 8) return false;
  const side = (x: number, y: number) => (dx - cx) * (y - cy) - (dy - cy) * (x - cx);
  const len = Math.hypot(dx - cx, dy - cy) || 1;
  const s1 = side(ax, ay), s2 = side(bx, by);
  const along = ((bx - cx) * (dx - cx) + (by - cy) * (dy - cy)) / (len * len);
  if (along < 0 || along > 1) return false;
  // it has to be a sweep: hovering on top of a string does nothing
  return s1 * s2 < 0 || (Math.abs(s2) / len < 0.22 && Math.abs(s2 - s1) / len > 0.03);
}
