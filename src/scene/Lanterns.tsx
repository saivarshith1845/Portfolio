import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { AdditiveBlending, BoxGeometry, CanvasTexture, Color, CylinderGeometry, InstancedMesh, MeshBasicMaterial, Object3D, PointLight, Points, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { finathon } from '../content';
import { clamp, damp, lerp, setUi, smooth, story } from '../story';
import { characterState } from './Character';
import { Fireworks } from './Fireworks';
import { along, three as figure } from './strokes';
import { Thread } from './Thread';
import { PRIZE, PRIZE_RIGHT, homeEnd, lanternCurve } from './places';
import { light } from './timeline';

const n = finathon.hours;

/** How far the lanterns have left the string to form the "3". */
export const prizeAt = (s: number) => smooth(5.215, 5.325, s) * (1 - smooth(5.94, 6.02, s));

function glowSprite() {
  const el = document.createElement('canvas');
  el.width = el.height = 64;
  const c = el.getContext('2d')!, g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,.75)');
  g.addColorStop(0.25, 'rgba(255,255,255,.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return new CanvasTexture(el);
}

/**
 * One paper lantern for every hour of Finathon. They light up along the
 * string, then lift away from it to write the place the team finished in.
 */
export function Lanterns() {
  const body = useRef<InstancedMesh>(null);
  const halo = useRef<Points>(null);
  const lead = useRef<PointLight>(null);
  const home = useRef<PointLight>(null);

  const { geo, mat, spots, three, haloPos, haloCol, sprite, tint } = useMemo(() => {
    const geo = mergeGeometries([
      new CylinderGeometry(0.13, 0.1, 0.3, 6).toNonIndexed(),
      new CylinderGeometry(0.05, 0.13, 0.06, 6).translate(0, 0.18, 0).toNonIndexed(),
      new BoxGeometry(0.012, 0.16, 0.012).translate(0, 0.28, 0).toNonIndexed(),
      new BoxGeometry(0.03, 0.12, 0.004).translate(0, -0.21, 0).toNonIndexed(),
    ])!;
    const spots = Array.from({ length: n }, (_, i) => lanternCurve.getPointAt(0.015 + (i / (n - 1)) * 0.8));
    const three = along(figure, n);
    const tint = ['#ffb84d', '#ff9a3d', '#ffc977', '#ff6f91'].map((h) => new Color(h));
    return { geo, mat: new MeshBasicMaterial({ toneMapped: false }), spots, three, haloPos: new Float32Array(n * 3), haloCol: new Float32Array(n * 3), sprite: glowSprite(), tint };
  }, []);
  const o = useMemo(() => new Object3D(), []);
  const c = useMemo(() => new Color(), []);
  const gold = useMemo(() => new Color('#ffae3d'), []);
  const hot = useMemo(() => new Color('#fff0c4'), []);
  const on = useMemo(() => new Float32Array(n), []);
  const a = useMemo(() => new Vector3(), []);

  useFrame(({ clock }, dt) => {
    const s = story.now, show = s > 4.5;
    body.current!.visible = halo.current!.visible = show;
    if (!show) {
      lead.current!.intensity = home.current!.intensity = 0;
      return;
    }
    const count = Math.round(clamp((s - 5.02) / 0.185) * n);
    if (s > 4.9) setUi({ lanterns: count });
    const t = clock.elapsedTime, size = story.mobile ? 2.1 : 2.6;
    const prize = prizeAt(s);

    for (let i = 0; i < n; i++) {
      on[i] = damp(on[i], i < count ? 1 : 0, 7, dt);
      const p = spots[i], big = i % 9 === 8 ? 1.5 : 1;
      // each one peels off a moment after the last
      const k = clamp(prize * 1.5 - (i / n) * 0.5), f = k * k * (3 - 2 * k);
      const arch = Math.sin(f * Math.PI);
      const [tx, ty] = three[i];
      a.copy(PRIZE).addScaledVector(PRIZE_RIGHT, tx * size + Math.sin(t * 0.8 + i) * 0.025);
      a.y += ty * size + Math.sin(t * 1.1 + i * 0.9) * 0.035;
      const scale = lerp(big, story.mobile ? 1.05 : 1.26, f);
      o.position.set(lerp(p.x, a.x, f) + arch * Math.sin(i * 2.4) * 1.2, lerp(p.y - 0.36 * big, a.y, f) + arch * 1.1, lerp(p.z, a.z, f) + arch * 1.5);
      o.rotation.set(Math.sin(t * 0.8 + i) * 0.07, i + arch * 5, Math.sin(t * 0.9 + i * 1.3) * 0.09);
      o.scale.setScalar(scale);
      o.updateMatrix();
      body.current!.setMatrixAt(i, o.matrix);
      o.position.toArray(haloPos, i * 3);

      // a shimmer runs along the figure once it has formed
      const run = f * Math.max(0, Math.sin(t * 2.4 - i * 0.28)) ** 8;
      const flick = 0.92 + 0.08 * Math.sin(t * 6 + i * 4.1) * Math.sin(t * 2.3 + i);
      const lit = on[i] * flick, hue = tint[i % 9 === 4 ? 3 : i % 3];
      c.copy(hue).lerp(gold, f * 0.8).lerp(hot, run * 0.85).multiplyScalar(0.1 + lerp(1.05, 0.92, f) * lit);
      body.current!.setColorAt(i, c);
      c.copy(hue).lerp(gold, f).multiplyScalar((lerp(0.85, 0.5, f) + run * 0.35) * lit * lerp(big, 1, f));
      c.toArray(haloCol, i * 3);
    }
    body.current!.instanceMatrix.needsUpdate = true;
    body.current!.instanceColor!.needsUpdate = true;
    halo.current!.geometry.attributes.color.needsUpdate = true;
    halo.current!.geometry.attributes.position.needsUpdate = true;
    lead.current!.position.copy(prize > 0.5 ? PRIZE : spots[clamp(count - 1, 0, n - 1)]);
    lead.current!.intensity = light.night * 5 * on[0];
    home.current!.intensity = light.night * 13 * smooth(5.6, 5.9, s);
  });

  return (
    <group>
      <instancedMesh ref={body} args={[geo, mat, n]} frustumCulled={false} />
      <points ref={halo} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[haloPos, 3]} />
          <bufferAttribute attach="attributes-color" args={[haloCol, 3]} />
        </bufferGeometry>
        <pointsMaterial size={2.1} map={sprite} vertexColors transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} fog={false} />
      </points>
      <LanternString />
      <Fireworks />
      <pointLight ref={lead} color="#ffae57" distance={9} decay={1.6} />
      <pointLight ref={home} color="#ffb163" position={[homeEnd.x + 1.5, homeEnd.y + 2.7, 1.6]} distance={11} decay={1.7} />
    </group>
  );
}

/** The string follows the curve in short straight runs, and dims while the "3" is up. */
function LanternString() {
  const runs = 12;
  return (
    <>
      {Array.from({ length: runs }, (_, i) => (
        <Thread
          key={i} sag={0} width={1.7} points={5} color="#ffdfb0"
          fade={() => 1 - prizeAt(story.now)}
          ends={(a, b) => {
            if (story.now < 4.6) return false;
            lanternCurve.getPointAt(i / runs, a);
            if (i === runs - 1) b.copy(characterState.handL);
            else lanternCurve.getPointAt((i + 1) / runs, b);
          }}
        />
      ))}
    </>
  );
}
