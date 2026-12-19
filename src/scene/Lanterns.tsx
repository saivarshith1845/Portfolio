import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, InstancedMesh, MeshBasicMaterial, Object3D, PointLight, Points, PointsMaterial, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { finathon } from '../content';
import { clamp, damp, lerp, setUi, smooth, story } from '../story';
import { characterState } from './Character';
import { Thread } from './Thread';
import { PRIZE, PRIZE_RIGHT, homeEnd, lanternCurve } from './places';
import { light } from './timeline';

const n = finathon.hours;

/** How far the lanterns have left the string to form the "3". */
export const prizeAt = (s: number) => smooth(5.17, 5.3, s) * (1 - smooth(5.94, 6.02, s));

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

/** Evenly spaced points along a drawn 3, two units tall. */
function figureThree() {
  const line: [number, number][] = [];
  const arc = (cy: number, r: number, from: number, to: number) => {
    for (let i = 0; i <= 80; i++) {
      const a = ((from + ((to - from) * i) / 80) * Math.PI) / 180;
      line.push([Math.cos(a) * r * 1.16, cy + Math.sin(a) * r]);
    }
  };
  arc(0.53, 0.47, 158, -82);
  arc(-0.47, 0.53, 82, -158);
  const len = [0];
  for (let i = 1; i < line.length; i++) len.push(len[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const total = len[len.length - 1];
  return Array.from({ length: n }, (_, k) => {
    const want = (k / (n - 1)) * total;
    let i = 1;
    while (i < len.length - 1 && len[i] < want) i++;
    const f = (want - len[i - 1]) / (len[i] - len[i - 1] || 1);
    return [lerp(line[i - 1][0], line[i][0], f), lerp(line[i - 1][1], line[i][1], f)];
  });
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
    const three = figureThree();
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
    const count = Math.round(clamp((s - 5.02) / 0.13) * n);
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
      <Fireworks sprite={sprite} />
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

const SPARKS = 110, SHELLS = 4, EVERY = 3.6;
const hues = ['#ffc25e', '#ff5f8f', '#7fe0a8', '#8fc2ff'].map((h) => new Color(h));

/** Fireworks behind the "3", only while it is in the sky. */
function Fireworks({ sprite }: { sprite: CanvasTexture }) {
  const ref = useRef<Points>(null);
  const { geo, mat, dirs, shells } = useMemo(() => {
    const geo = new BufferGeometry();
    const total = SPARKS * SHELLS;
    geo.setAttribute('position', new BufferAttribute(new Float32Array(total * 3), 3));
    geo.setAttribute('color', new BufferAttribute(new Float32Array(total * 3), 3));
    const dirs = Array.from({ length: total }, (_, i) => {
      const k = i % SPARKS, y = 1 - (2 * (k + 0.5)) / SPARKS, r = Math.sqrt(1 - y * y), a = k * 2.39996;
      return new Vector3(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(0.82 + ((k * 7) % 10) * 0.026);
    });
    const mat = new PointsMaterial({ size: 0.62, map: sprite, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false, fog: false });
    const shells = Array.from({ length: SHELLS }, (_, i) => ({ born: -i * (EVERY / SHELLS), at: new Vector3(), hue: i, n: i }));
    return { geo, mat, dirs, shells };
  }, [sprite]);

  useFrame(({ clock }) => {
    const m = ref.current!, t = clock.elapsedTime, s = story.now;
    const show = smooth(5.27, 5.32, s) * (1 - smooth(5.5, 5.55, s));
    m.visible = show > 0.01;
    if (!m.visible) return;
    const pos = geo.attributes.position as BufferAttribute, col = geo.attributes.color as BufferAttribute;
    shells.forEach((h, j) => {
      let age = t - h.born;
      if (age > EVERY) {
        h.born = age > EVERY * 2 ? t - j * (EVERY / SHELLS) : h.born + EVERY;
        h.n += SHELLS + 1;
        h.hue = h.n % hues.length;
        age = t - h.born;
        const side = (h.n % 2 ? 1 : -1) * (story.mobile ? 1.5 : 3.1 + (h.n % 3) * 0.7);
        h.at.copy(PRIZE).addScaledVector(PRIZE_RIGHT, side);
        h.at.y += ((h.n * 13) % 7) * 0.35 + 0.4;
        h.at.x += 3;
        h.at.z -= 5;
      }
      const grow = 3.5 * (1 - Math.exp(-2.6 * age)), bright = show * 1.9 * Math.max(0, 1 - age / 2.6) ** 1.5;
      for (let k = 0; k < SPARKS; k++) {
        const i = j * SPARKS + k, d = dirs[i];
        pos.setXYZ(i, h.at.x + d.x * grow, h.at.y + d.y * grow - 0.32 * age * age, h.at.z + d.z * grow);
        const tw = bright * (0.7 + 0.5 * Math.sin(t * 22 + k * 5)), c = hues[h.hue];
        col.setXYZ(i, c.r * tw, c.g * tw, c.b * tw);
      }
    });
    pos.needsUpdate = col.needsUpdate = true;
  });
  return <points ref={ref} geometry={geo} material={mat} frustumCulled={false} />;
}
