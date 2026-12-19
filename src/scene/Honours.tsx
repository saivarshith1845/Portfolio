import { type ThreeEvent, useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { AdditiveBlending, BoxGeometry, Color, CylinderGeometry, DoubleSide, Group, MeshBasicMaterial, RepeatWrapping, Sprite, SpriteMaterial, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { certificates, milestones } from '../content';
import { pickHonour } from '../pick';
import { clamp, damp, lerp, override, setUi, smooth, story } from '../story';
import { hoverKite } from './hover';
import { glow, paperLantern } from './paint';
import { HONOURS, PRIZE_RIGHT } from './places';

const items = [...milestones, ...certificates];
const hues = ['#ffb84d', '#ff8d6b', '#ffd27a', '#8fd6a6', '#9ec4ff'];
// across and up from the middle of the group, in metres
const wide = [[-2.2, 1.35], [0.15, 1.95], [2.35, 1.0], [-1.15, -1.0], [1.25, -1.25]];
const tall = [[-1.15, 1.75], [0.15, 2.75], [1.25, 1.7], [-0.72, 0.42], [0.75, 0.3]];
const toCamera = new Vector3(-PRIZE_RIGHT.z, 0, PRIZE_RIGHT.x);

/** A sky lantern for each of the other hackathons and certificates. */
export function Honours() {
  const refs = useRef<(Group | null)[]>([]);
  const parts = useMemo(() => {
    const shade = new CylinderGeometry(0.76, 0.58, 1.28, 4, 1, true, Math.PI / 4);
    const frame = mergeGeometries([
      new BoxGeometry(1.16, 0.06, 1.16).translate(0, 0.65, 0),
      new BoxGeometry(0.5, 0.05, 0.5).translate(0, 0.73, 0),
      new BoxGeometry(0.9, 0.06, 0.9).translate(0, -0.65, 0),
      new BoxGeometry(0.05, 0.42, 0.012).translate(0, -0.88, 0),
      new BoxGeometry(0.1, 0.16, 0.014).translate(0, -1.12, 0),
    ])!;
    const halo = glow();
    return {
      shade, frame,
      wood: new MeshBasicMaterial({ color: '#3a1f22' }),
      paper: items.map((m, i) => {
        const map = paperLantern(m.name, m.when, hues[i]);
        map.wrapS = RepeatWrapping;
        map.repeat.x = 4;
        return new MeshBasicMaterial({ map, side: DoubleSide, toneMapped: false, fog: false });
      }),
      halo: items.map((_, i) => new SpriteMaterial({ map: halo, color: hues[i], blending: AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false })),
    };
  }, []);
  const st = useMemo(() => items.map(() => ({ near: 0, spin: 0 })), []);
  const seen = useRef(0);
  const c = useMemo(() => new Color(), []);

  useFrame(({ clock }, dt) => {
    const s = story.now, t = clock.elapsedTime;
    const rise = smooth(5.52, 5.68, s), leave = smooth(5.93, 6.02, s);
    if (override.honour >= 0 && Math.abs(story.target - override.honourAt) > 0.04) override.honour = -1;
    const active = override.honour >= 0 ? override.honour : clamp(Math.floor(((s - 5.66) / 0.27) * items.length), 0, items.length - 1);
    if (s > 5.5) setUi({ honour: active });
    if (seen.current !== override.honours) {
      seen.current = override.honours;
      if (override.honour >= 0) st[override.honour].spin = Math.PI * 2;
    }
    const spots = story.mobile ? tall : wide, fit = story.mobile ? 0.6 : 1;
    refs.current.forEach((g, i) => {
      if (!g) return;
      g.visible = rise > 0.01 && leave < 0.99;
      if (!g.visible) return;
      const k = st[i], w = t * 0.7 + i * 1.9;
      k.near = damp(k.near, i === active ? 1 : 0, 5, dt);
      k.spin = damp(k.spin, 0, 2.6, dt);
      const up = clamp(rise * 1.6 - i * 0.15);
      const e = 1 - (1 - up) ** 3;
      g.position.copy(HONOURS).addScaledVector(PRIZE_RIGHT, spots[i][0] + Math.sin(w) * 0.08).addScaledVector(toCamera, k.near * 1.5);
      g.position.y += spots[i][1] + Math.sin(w * 1.3) * 0.09 - (1 - e) * 7 + leave * 5 + k.near * 0.06;
      g.rotation.set(Math.sin(w * 1.1) * 0.04, Math.atan2(toCamera.x, toCamera.z) + Math.sin(w * 0.8) * 0.16 * (1 - k.near * 0.7) + k.spin, Math.sin(w) * 0.05);
      g.scale.setScalar(fit * lerp(0.98, 1.22, k.near));
      const flick = 1 + 0.04 * Math.sin(t * 7 + i * 3) * Math.sin(t * 2.7 + i);
      parts.paper[i].color.copy(c.setScalar(lerp(0.5, 1.12, k.near) * flick));
      parts.halo[i].opacity = lerp(0.16, 0.62, k.near) * flick * e * (1 - leave);
    });
  });

  return (
    <group>
      {items.map((m, i) => (
        <group
          key={m.name}
          ref={(g: Group | null) => void (refs.current[i] = g)}
          visible={false}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            if (story.now < 5.6) return;
            e.stopPropagation();
            pickHonour(i);
          }}
          {...hoverKite}
        >
          <mesh geometry={parts.shade} material={parts.paper[i]} />
          <mesh geometry={parts.frame} material={parts.wood} />
          <sprite material={parts.halo[i]} scale={[4.6, 4.6, 1]} raycast={noHit} renderOrder={-0.5} />
        </group>
      ))}
    </group>
  );
}

const noHit: Sprite['raycast'] = () => {};
