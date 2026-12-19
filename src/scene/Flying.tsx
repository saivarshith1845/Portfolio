import { type ThreeEvent, useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Group, Vector3 } from 'three';
import { projects } from '../content';
import { clamp, damp, getUi, lerp, setUi, smooth, story } from '../story';
import { characterState } from './Character';
import { Honours } from './Honours';
import { Kite } from './Kite';
import { Lanterns } from './Lanterns';
import { SkillLine } from './SkillLine';
import { Thread } from './Thread';
import { hoverIf, hoverKite } from './hover';
import { TURMERIC, heroKite, projectKites } from './paint';
import { lanternCurve, projectSpots } from './places';

const clockNow = { t: 0 };
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** The kite he flies in the opening. It leans after the cursor, and loops when tapped. */
function HeroKite() {
  const ref = useRef<Group>(null);
  const map = useMemo(heroKite, []);
  const state = useMemo(() => ({ pos: new Vector3(0.3, 1.6, 0.4), prev: new Vector3(), goal: new Vector3(), vx: 0 }), []);
  const bridle = useRef(new Vector3());

  useFrame(({ clock }, dt) => {
    clockNow.t = clock.elapsedTime;
    const g = ref.current;
    if (!g) return;
    const s = story.now, t = clock.elapsedTime, me = characterState.position;
    g.visible = s < 1.0 || (s > 2.0 && s < 2.99);
    if (!g.visible) return;
    const sway = Math.sin(t * 0.6) * 0.28 + Math.sin(t * 1.43) * 0.1;
    if (s < 1.5) {
      const away = smooth(0.6, 0.98, s);
      const wide = story.mobile ? 0.45 : 1;
      state.goal.set(me.x + 1.55 * wide + sway + story.pointer.x * 0.75, me.y + (story.mobile ? 3.15 : 3.3) + Math.sin(t * 0.9) * 0.14 + story.pointer.y * 0.4 + away * 4, me.z - 2.3);
      // launch: straight up out of his hands, with a wobble that settles
      const k = easeOut(clamp(story.intro));
      const wob = Math.sin(story.intro * 16) * (1 - k) * 0.5;
      state.goal.set(lerp(characterState.handL.x + 0.15, state.goal.x, k) + wob, lerp(characterState.handL.y + 0.1, state.goal.y, k ** 0.8), lerp(characterState.handL.z, state.goal.z, k));
    } else {
      state.goal.set(me.x + (story.mobile ? 1.3 : 2.6) + sway, me.y + (story.mobile ? 3.3 : 4.3) + Math.sin(t * 0.9) * 0.14, me.z - 2.2);
    }
    state.prev.copy(state.pos);
    const rate = story.intro < 1 ? 9 : 2.6;
    if (state.pos.distanceTo(state.goal) > 12) state.pos.copy(state.goal);
    state.pos.set(damp(state.pos.x, state.goal.x, rate, dt), damp(state.pos.y, state.goal.y, rate, dt), damp(state.pos.z, state.goal.z, rate, dt));
    state.vx = damp(state.vx, clamp((state.pos.x - state.prev.x) / Math.max(dt, 0.004), -4, 4), 5, dt);

    const loop = clamp((t - story.loopAt) / 1.5);
    const a = loop < 1 ? loop * loop * (3 - 2 * loop) * Math.PI * 2 : 0;
    g.position.copy(state.pos);
    g.position.x += Math.sin(a) * 0.75;
    g.position.y += (1 - Math.cos(a)) * 0.55 - (a ? 0.2 : 0);
    const size = 1.02 * lerp(0.35, 1, clamp(story.intro * 2));
    g.scale.setScalar(size);
    g.rotation.set(-0.32 + Math.sin(t * 1.1) * 0.06, 0.12, -state.vx * 0.22 - sway * 0.25 - a);
    g.updateMatrixWorld();
    bridle.current.set(0, 0.08, 0.02).applyMatrix4(g.matrixWorld);
  });

  return (
    <>
      <Kite
        ref={ref} map={map} tail={TURMERIC} glow={0.42}
        onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); story.loopAt = clockNow.t; }}
        {...hoverKite}
      />
      <Thread
        wind={0.02} sag={0.045}
        ends={(a, b) => {
          if (!ref.current?.visible || (story.now > 0.84 && story.now < 2)) return false;
          a.copy(characterState.handL);
          b.copy(bridle.current);
        }}
      />
      {/* the slack between his hands, from the reel to the string */}
      <Thread
        sag={0.18} points={12}
        ends={(a, b) => {
          const s = story.now;
          if ((s > 0.84 && s < 2) || (s > 2.99 && s < 3.97) || s > 5.9) return false;
          a.copy(characterState.handR);
          b.copy(characterState.handL);
        }}
      />
    </>
  );
}

/** Three big kites in the evening sky, one for each project. */
function ProjectKites() {
  const maps = useMemo(projectKites, []);
  const tails = [TURMERIC, '#cf2233', TURMERIC];
  const refs = useRef<(Group | null)[]>([]);
  const near = useMemo(() => new Float32Array(3), []);
  useFrame(({ clock }, dt) => {
    const open = getUi().project;
    refs.current.forEach((g, i) => {
      if (!g) return;
      const t = clock.elapsedTime + i * 2.6;
      near[i] = damp(near[i], open === projects[i].id ? 1 : 0, 4, dt);
      const c = projectSpots[i];
      g.position.set(c.x + Math.sin(t * 0.5) * 0.16, c.y + Math.sin(t * 0.8) * 0.12, c.z + near[i] * 1.6);
      g.rotation.set(-0.1 + Math.sin(t * 0.7) * 0.04, -0.12 + story.pointer.x * 0.1, Math.sin(t * 0.5 + 1) * 0.055);
      g.scale.setScalar(3.9);
    });
  });
  const lit = (a: number, b: number) => story.now > a && story.now < b;
  return (
    <group>
      {maps.map((m, i) => (
        <Kite
          key={i} ref={(g: Group | null) => void (refs.current[i] = g)} map={m} tail={tails[i]} glow={0.36}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            if (Math.round((story.now - 4.27) / 0.28) !== i) return;
            e.stopPropagation();
            setUi({ project: projects[i].id });
          }}
          {...hoverIf(() => lit(4.1, 5))}
        />
      ))}
      <Thread sag={0.10} width={1.8} points={40} ends={(a, b) => { if (!lit(3.98, 4.6)) return false; a.copy(characterState.handL); corner(b, refs.current[0], -0.25, -0.25); }} />
      <Thread sag={0.12} width={1.8} points={32} ends={(a, b) => { if (!lit(4.05, 5.1)) return false; corner(a, refs.current[0], 0.48); corner(b, refs.current[1], -0.48); }} />
      <Thread sag={0.12} width={1.8} points={32} ends={(a, b) => { if (!lit(4.3, 5.3)) return false; corner(a, refs.current[1], 0.48); corner(b, refs.current[2], -0.48); }} />
      <Thread sag={0.10} width={1.8} points={32} ends={(a, b) => { if (!lit(4.6, 6)) return false; corner(a, refs.current[2], 0.48); lanternCurve.getPoint(0, b); }} />
    </group>
  );
}
/** Tied at the corners, so the string never crosses the mark. */
const corner = (v: Vector3, g: Group | null | undefined, x: number, y = 0) => (g ? v.set(x, y, -0.05).applyMatrix4(g.matrixWorld) : v);

export function Flying() {
  return (
    <>
      <HeroKite />
      <SkillLine />
      <ProjectKites />
      <Lanterns />
      <Honours />
    </>
  );
}
