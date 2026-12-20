import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Group, type PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { clamp, damp, gazing, lerp, smooth, story } from '../story';
import { characterState } from './Character';
import { Banners } from './Banners';
import { Stars } from './Stars';
import { Kite } from './Kite';
import { Lanterns } from './Lanterns';
import { SkillLine } from './SkillLine';
import { Thread } from './Thread';
import { Fight, PLANE_Z } from './Fight';
import { Flock } from './Flock';
import { Herald } from './Herald';
import { hoverKite } from './hover';
import { makePage, type Pose } from './page';
import { TURMERIC, heroKite } from './paint';

const clockNow = { t: 0 };

const pose = (): Pose => ({ pos: new Vector3(), quat: new Quaternion(), size: 1 });

/** The kite the page turns into. It leans after the cursor, and loops when tapped. */
function HeroKite() {
  const ref = useRef<Group>(null);
  const map = useMemo(heroKite, []);
  const state = useMemo(() => ({ pos: new Vector3(0.3, 1.6, 0.4), prev: new Vector3(), goal: new Vector3(), vx: 0 }), []);
  const bridle = useRef(new Vector3());
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const page = useMemo(() => makePage(map), [map]);
  const [home, fly] = useMemo(() => [pose(), pose()], []);

  useFrame(({ clock }, dt) => {
    clockNow.t = clock.elapsedTime;
    const g = ref.current;
    if (!g) return;
    const s = story.now, t = clock.elapsedTime, me = characterState.position;
    g.visible = s < 1.0 || (s > 2.0 && s < 2.99);
    if (!g.visible) {
      page.mesh.visible = false;
      return;
    }
    const sway = Math.sin(t * 0.6) * 0.28 + Math.sin(t * 1.43) * 0.1;
    if (s < 1.5) {
      const away = smooth(0.6, 0.98, s);
      const wide = story.mobile ? 0.45 : 1;
      state.goal.set(me.x + 1.55 * wide + sway + story.pointer.x * 0.75, me.y + (story.mobile ? 3.15 : 3.3) + Math.sin(t * 0.9) * 0.14 + story.pointer.y * 0.4 + away * 4, me.z - 2.3);
      // above the name while that is being written
      state.goal.y += gazing() * (story.mobile ? 4.4 : 2.5);
      // in the fight it goes exactly where it is steered
      const f = smooth(0, 1, story.fight);
      if (f > 0) state.goal.lerp(B.set(story.steer.x, story.steer.y, PLANE_Z), f);
    } else {
      state.goal.set(me.x + (story.mobile ? 1.3 : 2.6) + sway, me.y + (story.mobile ? 3.3 : 4.3) + Math.sin(t * 0.9) * 0.14, me.z - 2.2);
    }
    state.prev.copy(state.pos);
    const rate = lerp(2.6, 9, story.fight);
    if (state.pos.distanceTo(state.goal) > 12) state.pos.copy(state.goal);
    state.pos.set(damp(state.pos.x, state.goal.x, rate, dt), damp(state.pos.y, state.goal.y, rate, dt), damp(state.pos.z, state.goal.z, rate, dt));
    state.vx = damp(state.vx, clamp((state.pos.x - state.prev.x) / Math.max(dt, 0.004), -4, 4), 5, dt);

    const loop = clamp((t - story.loopAt) / 1.5);
    const a = loop < 1 ? loop * loop * (3 - 2 * loop) * Math.PI * 2 : 0;
    g.position.copy(state.pos);
    g.position.x += Math.sin(a) * 0.75;
    g.position.y += (1 - Math.cos(a)) * 0.55 - (a ? 0.2 : 0);
    const size = 1.02 * lerp(1, story.mobile ? 1.15 : 1.5, story.fight);
    g.scale.setScalar(size);
    g.rotation.set(-0.32 + Math.sin(t * 1.1) * 0.06, 0.12, -state.vx * 0.22 - sway * 0.25 * (1 - story.fight) - a);
    if (story.fold < 1 || story.cover > 0) {
      home.pos.copy(g.position);
      home.quat.copy(g.quaternion);
      home.size = size;
      g.visible = page.update(story.fold < 1 ? story.fold : 0, story.cover, camera, home, fly);
      g.position.copy(fly.pos);
      g.quaternion.copy(fly.quat);
      g.scale.setScalar(fly.size);
    } else page.mesh.visible = false;
    g.updateMatrixWorld();
    bridle.current.set(0, 0.08, 0.02).applyMatrix4(g.matrixWorld);
    characterState.kite.copy(g.position);
    characterState.kiteTilt = g.rotation.z;
  });

  return (
    <>
      <primitive object={page.mesh} />
      <Kite
        ref={ref} name="hero-kite" map={map} tail={TURMERIC} glow={0.42}
        onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); story.loopAt = clockNow.t; }}
        {...hoverKite}
      />
      <Thread
        wind={0.02} sag={0.045} fade={() => smooth(0.8, 0.97, story.fold)}
        ends={(a, b) => {
          if (!ref.current?.visible || story.fold < 0.8 || (story.now > 0.84 && story.now < 2)) return false;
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

const small = Math.min(window.innerWidth, window.innerHeight) < 700;
const B = new Vector3();

export function Flying() {
  return (
    <>
      <HeroKite />
      <SkillLine />
      <Herald count={small ? 1400 : 2800} />
      <Flock count={small ? 1000 : 1900} />
      <Fight />
      <Lanterns />
      <Stars />
      <Banners />
    </>
  );
}
