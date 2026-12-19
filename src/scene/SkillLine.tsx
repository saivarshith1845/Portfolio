import { type ThreeEvent, useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, DynamicDrawUsage, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { pickSkill } from '../pick';
import { clamp, damp, lerp, override, setUi, smooth, story } from '../story';
import { characterState } from './Character';
import { Kite } from './Kite';
import { Thread } from './Thread';
import { hoverKite } from './hover';
import { INK, PAPER, PINK, TURMERIC, skillKites } from './paint';
import { LINE_Y, skillRoof, skillX } from './places';

const FLIGHT = 2.9; // seconds from the line to hovering in front of you
const sagAt = (i: number) => {
  const u = (skillX(i) - skillRoof.x + 4.05) / 8.1;
  return 4 * u * (1 - u) * 0.16;
};
const tails = [PAPER, TURMERIC, PINK, PINK, INK, TURMERIC];

/** Up off the line, a wide swoop across the roof, a loop, and in towards the camera. */
function flightPath(i: number, from: Vector3) {
  const cx = story.mobile ? skillX(i) : skillRoof.x + 0.35;
  const w = story.mobile ? 0.36 : 1;
  const d = skillX(i) < cx || (story.mobile && i % 2) ? 1 : -1;
  const y = skillRoof.y, at = (x: number, h: number, z: number) => new Vector3(cx + d * x * w, y + h, z);
  return new CatmullRomCurve3(
    [
      from.clone(),
      from.clone().add(new Vector3(-d * 0.35 * w, 0.75, 0.7)),
      at(0.6, 2.75, 1.4),
      at(2.7, 2.3, 2.4),
      at(2.2, 1.1, 2.9),
      at(0.2, 1.0, 3.0),
      at(-1.8, 1.7, 2.8),
      at(-1.6, 2.3, 2.2),
      at(-0.5, 2.15, 2.3),
      at(0, story.mobile ? 1.5 : 1.36, story.mobile ? 1.6 : 2.7),
    ],
    false,
    'centripetal',
  );
}

const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Six kites pegged along a line. Pick one and it takes off. */
export function SkillLine() {
  const maps = useMemo(skillKites, []);
  const refs = useRef<(Group | null)[]>([]);
  const st = useMemo(
    () => ({
      kites: maps.map((_, i) => ({ pos: new Vector3(skillX(i), LINE_Y - 0.6, 0), roll: 0, size: 0.98, pull: 0 })),
      seen: 0, flying: -1, t0: 0, path: null as CatmullRomCurve3 | null, out: 0, gust: 0,
      slot: new Vector3(), next: new Vector3(), v: new Vector3(), bridle: new Vector3(), tail: new Vector3(),
    }),
    [maps],
  );

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime, s = story.now, here = s > 2.9 && s < 4;
    if (override.skill >= 0 && Math.abs(story.target - override.at) > 0.045) override.skill = -1;
    const scrolled = clamp(Math.floor(((s - 3.14) / 0.66) * 6), 0, 5);
    const active = override.skill >= 0 ? override.skill : scrolled;
    if (here) setUi({ skill: active });

    if (override.launches !== st.seen) {
      st.seen = override.launches;
      if (override.skill >= 0) {
        st.flying = override.skill;
        st.t0 = t;
        st.path = flightPath(st.flying, st.kites[st.flying].pos);
      }
    }
    if (override.skill < 0) st.flying = -1;

    const on = smooth(3.0, 3.12, s) * (1 - smooth(3.86, 3.96, s));
    const u = st.flying >= 0 ? clamp((t - st.t0) / FLIGHT) : 1;
    st.gust = damp(st.gust, u < 1 ? 1 : 0, 3, dt);
    st.out = damp(st.out, st.flying >= 0 ? 1 : 0, 5, dt);

    refs.current.forEach((g, i) => {
      if (!g) return;
      const k = st.kites[i], w = t + i * 1.7;
      const flying = i === st.flying && st.path;
      k.pull = damp(k.pull, i === active && st.flying < 0 ? on : 0, 5, dt);
      k.size = damp(k.size, flying ? (story.mobile ? 1.2 : 1.5) : lerp(0.98, 1.42, k.pull), flying ? 2.4 : 5, dt);
      const rock = Math.sin(w * 2.6) * 0.16 * st.gust;

      if (flying) {
        // quick off the line, easing into the hover
        const e = 1 - (1 - u) ** 2.1;
        st.path!.getPointAt(e, st.next);
        st.v.subVectors(st.next, k.pos).divideScalar(Math.max(dt, 0.004));
        const settle = smooth(0.72, 1, u);
        st.next.x += Math.sin(t * 0.9) * 0.12 * settle;
        st.next.y += Math.sin(t * 1.3) * 0.07 * settle;
        k.pos.copy(st.next);
        // the nose points where it's going, until it settles
        const speed = Math.hypot(st.v.x, st.v.y);
        const aim = Math.atan2(-st.v.x, st.v.y) * clamp(speed / 2.5) * (1 - settle) + Math.sin(t * 1.1) * 0.07 * settle;
        k.roll += turn(aim - k.roll) * (1 - Math.exp(-9 * dt));
        g.rotation.set(-0.2 + Math.sin(t * 1.4) * 0.05, clamp(st.v.x * 0.06, -0.5, 0.5) + Math.sin(t * 0.8) * 0.1 * settle, k.roll);
      } else {
        const p = k.pull;
        st.slot.set(skillX(i), LINE_Y - 0.04 - k.size * 0.5 + 0.02 * Math.sin(w) - sagAt(i), p * 0.9);
        const far = k.pos.distanceTo(st.slot);
        if (!here) k.pos.copy(st.slot);
        else k.pos.lerp(st.slot, 1 - Math.exp(-(far > 0.5 ? 3.2 : 9) * dt));
        k.roll += turn(Math.sin(w * 0.7) * 0.05 + rock - k.roll) * (1 - Math.exp(-6 * dt));
        g.rotation.set(0.05 * Math.sin(w * 0.9) - p * 0.16 - Math.abs(rock) * 0.8, Math.sin(w * 0.55) * 0.13 * (1 - p * 0.7) + rock, k.roll);
      }
      g.position.copy(k.pos);
      g.scale.setScalar(k.size);
      if (i === st.flying) {
        g.updateMatrixWorld();
        st.bridle.set(0, 0.06, -0.02).applyMatrix4(g.matrixWorld);
        st.tail.set(0, -0.58, -0.03).applyMatrix4(g.matrixWorld);
      }
    });
    characterState.watching = damp(characterState.watching, st.flying >= 0 && on > 0.5 ? 1 : 0, 4, dt);
    if (st.flying >= 0) characterState.watch.copy(st.bridle);
  });

  return (
    <group>
      {maps.map((m, i) => (
        <Kite
          key={i}
          ref={(g: Group | null) => void (refs.current[i] = g)}
          map={m}
          tail={tails[i]}
          glow={0.2}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            pickSkill(i);
          }}
          {...hoverKite}
        />
      ))}
      <Ribbon at={st.tail} shown={() => st.out} color={() => tails[Math.max(0, st.flying)]} />
      <Thread
        sag={0.02} width={2} color="#f7ead2"
        ends={(a, b) => {
          a.set(skillRoof.x - 4.05, LINE_Y + 0.02, 0);
          b.set(skillRoof.x + 4.05, LINE_Y + 0.02, 0);
          return story.now > 2.3 && story.now < 4.4;
        }}
      />
      {/* from his hand: to the pole, and to whichever kite he is flying */}
      <Thread
        sag={0.03} width={1.6}
        ends={(a, b) => {
          a.copy(characterState.handL);
          b.set(skillRoof.x - 4.05, LINE_Y + 0.02, 0);
          return story.now > 2.995 && story.now < 3.97;
        }}
      />
      <Thread
        sag={0.05} width={2} wind={0.015}
        ends={(a, b) => {
          a.copy(characterState.handL);
          b.copy(st.bridle);
          return st.flying >= 0 && story.now > 2.995 && story.now < 3.97;
        }}
      />
    </group>
  );
}

const N = 24, SEG = 0.078;

/** A cloth tail that trails wherever the kite has been. */
function Ribbon({ at, shown, color }: { at: Vector3; shown: () => number; color: () => string }) {
  const ref = useRef<Mesh>(null);
  const { geo, mat, pts, cols } = useMemo(() => {
    const geo = new BufferGeometry();
    const pos = new BufferAttribute(new Float32Array(N * 6), 3);
    pos.setUsage(DynamicDrawUsage);
    const cols = new BufferAttribute(new Float32Array(N * 6), 3);
    geo.setAttribute('position', pos);
    geo.setAttribute('color', cols);
    const idx: number[] = [];
    for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    geo.setIndex(idx);
    return { geo, cols, mat: new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }), pts: Array.from({ length: N }, () => new Vector3()) };
  }, []);
  const tmp = useMemo(() => ({ d: new Vector3(), c: new Color(), paper: new Color('#fff3dc'), last: '' }), []);

  useFrame(({ clock }, dt) => {
    const k = shown(), m = ref.current!;
    m.visible = k > 0.02 && story.now < 4;
    if (!m.visible) {
      pts.forEach((p) => p.copy(at));
      return;
    }
    const t = clock.elapsedTime, step = Math.min(dt, 0.033);
    if (pts[0].distanceTo(at) > 4) pts.forEach((p) => p.copy(at));
    pts[0].copy(at);
    for (let i = 1; i < N; i++) {
      const p = pts[i];
      p.x += (1.0 + Math.sin(t * 3.1 - i * 0.42) * 0.9) * step;
      p.y -= 0.8 * step;
      p.z += Math.sin(t * 2.2 - i * 0.3) * 0.4 * step;
      tmp.d.subVectors(p, pts[i - 1]);
      const len = tmp.d.length();
      if (len > SEG) p.copy(pts[i - 1]).addScaledVector(tmp.d, SEG / len);
    }
    const pos = geo.attributes.position as BufferAttribute;
    for (let i = 0; i < N; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)], p = pts[i];
      tmp.d.subVectors(b, a);
      const l = Math.hypot(tmp.d.x, tmp.d.y) || 1, w = 0.055 * k * (1 - 0.45 * (i / N));
      const nx = (-tmp.d.y / l) * w, ny = (tmp.d.x / l) * w;
      pos.setXYZ(i * 2, p.x + nx, p.y + ny, p.z);
      pos.setXYZ(i * 2 + 1, p.x - nx, p.y - ny, p.z);
    }
    pos.needsUpdate = true;
    const hue = color();
    if (hue !== tmp.last) {
      tmp.last = hue;
      for (let i = 0; i < N; i++) {
        const c = Math.floor(i / 4) % 2 ? tmp.paper : tmp.c.set(hue === PAPER ? TURMERIC : hue);
        cols.setXYZ(i * 2, c.r, c.g, c.b);
        cols.setXYZ(i * 2 + 1, c.r, c.g, c.b);
      }
      cols.needsUpdate = true;
    }
  });
  return <mesh ref={ref} geometry={geo} material={mat} frustumCulled={false} />;
}
