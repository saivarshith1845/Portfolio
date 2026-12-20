import { type ThreeEvent, useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { CylinderGeometry, DoubleSide, Group, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';
import { certificates, milestones } from '../content';
import { pickHonour } from '../pick';
import { clamp, damp, getUi, lerp, override, setUi, smooth, story } from '../story';
import { hoverIf } from './hover';
import { Kite } from './Kite';
import { Thread } from './Thread';
import { GREEN, TURMERIC, banner, skillKites } from './paint';
import { HONOURS, PRIZE_RIGHT } from './places';

/**
 * The certificates. The Python kite and the C kite from the skills line come
 * back, each carrying a rolled cloth, and let it fall open in the sky.
 */

const WIDE = 2.3, LONG = 3.2;

const vert = /* glsl */ `
uniform float uOpen, uTime, uSeed, uGust;
varying vec2 vUv; varying vec3 vN;
void main() {
  vUv = uv;
  float q = ${(LONG / 2).toFixed(2)} - position.y;                 // how far down the cloth
  float hang = uOpen * ${LONG.toFixed(2)};
  float x = position.x, y, z;
  // what hangs free moves with the wind, most at the foot
  float k = min(q, hang), amp = (0.035 + uGust * 0.09) * smoothstep(0.0, 1.6, k);
  float w = k * 2.6 - uTime * 2.7 + uSeed + x * 0.8;
  y = -k;
  z = sin(w) * amp + k * k * 0.018;
  vec3 n = normalize(vec3(-cos(w) * amp * 0.8, cos(w) * amp * 2.6, 1.0));
  if (q > hang) {
    // the rest is still on the roll
    float R = 0.10 + 0.045 * (1.0 - uOpen), a = (q - hang) / R, r = R * (1.0 - a * 0.006);
    y -= sin(a) * r;
    z += R - cos(a) * r;
    n = vec3(0.0, -sin(a), cos(a));
  }
  vN = normalize(normalMatrix * n);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(x, y, z, 1.0);
}`;
const frag = /* glsl */ `
uniform sampler2D map; uniform float uGlow;
varying vec2 vUv; varying vec3 vN;
void main() {
  vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
  float light = 0.62 + 0.46 * dot(n, normalize(vec3(-0.4, 0.45, 0.8)));
  // lantern light from below warms the foot of the cloth
  vec3 c = texture2D(map, vUv).rgb * light * mix(vec3(1.0), vec3(1.12, 0.98, 0.84), 1.0 - vUv.y) * uGlow;
  gl_FragColor = vec4(gl_FrontFacing ? c : c * 0.62, 1.0);
  #include <colorspace_fragment>
}`;

const spots = { wide: [[-1.6, 1.95], [1.75, 1.55]], tall: [[-0.92, 2.75], [0.98, 2.5]] };
const toCamera = new Vector3(-PRIZE_RIGHT.z, 0, PRIZE_RIGHT.x);
const open = () => story.now > 5.79 && story.now < 5.96;
const noHit = () => {};

export function Banners() {
  const cloths = useRef<(Group | null)[]>([]), kites = useRef<(Group | null)[]>([]);
  const parts = useMemo(() => {
    const papers = skillKites();
    return {
      cloth: new PlaneGeometry(WIDE, LONG, 14, 90),
      rod: new CylinderGeometry(0.035, 0.035, WIDE + 0.26, 8).rotateZ(Math.PI / 2),
      wood: new MeshBasicMaterial({ color: '#8a5a34' }),
      kite: [papers[1], papers[0]],
      tail: [GREEN, TURMERIC],
      mat: certificates.map(
        (c, i) =>
          new ShaderMaterial({
            vertexShader: vert, fragmentShader: frag, side: DoubleSide,
            uniforms: { map: { value: banner(i, c.name, c.by, c.when) }, uOpen: { value: 0 }, uTime: { value: 0 }, uSeed: { value: i * 2 }, uGust: { value: 0 }, uGlow: { value: 1 } },
          }),
      ),
    };
  }, []);
  const st = useMemo(() => certificates.map(() => ({ open: 0, near: 0, gust: 0, yaw: 0 })), []);
  const seen = useRef(0);
  const corner = useMemo(() => new Vector3(), []);

  useFrame(({ clock }, delta) => {
    const s = story.now, t = clock.elapsedTime, dt = Math.min(delta, 0.04), first = milestones.length;
    const come = smooth(5.735, 5.82, s), leave = smooth(5.95, 6.02, s), on = come > 0.005 && leave < 0.99;
    if (s > 5.765) setUi({ honour: override.honour >= first ? override.honour : s < 5.875 ? first : first + 1 });
    const fresh = seen.current !== override.honours;
    seen.current = override.honours;
    const at = story.mobile ? spots.tall : spots.wide, fit = story.mobile ? 0.62 : 1;
    certificates.forEach((_, i) => {
      const g = cloths.current[i], k = kites.current[i], b = st[i];
      if (!g || !k) return;
      g.visible = k.visible = on;
      if (!on) {
        b.open = 0;
        return;
      }
      // choosing one shakes it out again
      if (fresh && override.honour === first + i) {
        b.open = Math.min(b.open, 0.25);
        b.gust = 1;
      }
      b.open = damp(b.open, come > 0.75 + i * 0.12 ? 1 : 0, 2.6, dt);
      b.near = damp(b.near, getUi().honour === first + i ? 1 : 0, 5, dt);
      b.gust = damp(b.gust, 0, 1.4, dt);
      const c = clamp(come * 1.25 - i * 0.2), e = 1 - (1 - c) ** 3, w = t * 0.8 + i * 2.4;
      g.position.copy(HONOURS).addScaledVector(PRIZE_RIGHT, at[i][0] + Math.sin(w) * 0.06 + (1 - e) * 5).addScaledVector(toCamera, b.near * 0.9);
      g.position.y += at[i][1] + Math.sin(w * 1.2) * 0.05 + (1 - e) * 5 + leave * 7;
      b.yaw = damp(b.yaw, story.pointer.x * 0.28 - 0.1, 3, dt);
      g.rotation.set(0, Math.atan2(toCamera.x, toCamera.z) + b.yaw + Math.sin(w * 0.7) * 0.05, Math.sin(w) * 0.025);
      g.scale.setScalar(fit * lerp(1, 1.06, b.near));
      const u = parts.mat[i].uniforms;
      u.uOpen.value = clamp(b.open, 0.02, 0.985);
      u.uTime.value = t;
      u.uGust.value = b.gust;
      u.uGlow.value = lerp(0.6, 1.02, b.near);
      // the kite rides above, a little behind the sway of the cloth
      k.position.copy(g.position).addScaledVector(PRIZE_RIGHT, Math.sin(w - 0.6) * 0.16 * fit);
      k.position.y += (1.28 + Math.sin(w * 1.2 - 0.5) * 0.05) * fit;
      k.rotation.set(-0.15, g.rotation.y - b.yaw * 0.5, Math.sin(w - 0.4) * 0.1);
      k.scale.setScalar(1.12 * fit);
    });
  });

  return (
    <>
      {certificates.map((c, i) => (
        <group key={c.name}>
          <group
            ref={(g: Group | null) => void (cloths.current[i] = g)} visible={false}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              if (!open()) return;
              e.stopPropagation();
              override.honour = -1; // so the same one can be shaken out twice
              pickHonour(milestones.length + i);
            }}
            {...hoverIf(open)}
          >
            <mesh geometry={parts.cloth} material={parts.mat[i]} frustumCulled={false} raycast={noHit} />
            <mesh geometry={parts.rod} material={parts.wood} />
            <mesh position={[0, -LONG / 2, 0]} visible={false}>
              <planeGeometry args={[WIDE, LONG]} />
            </mesh>
          </group>
          <Kite ref={(g: Group | null) => void (kites.current[i] = g)} map={parts.kite[i]} tail={parts.tail[i]} glow={0.75} visible={false} />
          {[-1, 1].map((side) => (
            <Thread
              key={side} sag={0} width={1.5} points={4} color="#ffdfb0"
              ends={(a, b) => {
                const g = cloths.current[i], k = kites.current[i];
                if (!g?.visible || !k) return false;
                a.copy(k.position);
                b.copy(corner.set(side * (WIDE / 2 + 0.06), 0, 0).applyEuler(g.rotation).multiplyScalar(g.scale.x).add(g.position));
              }}
            />
          ))}
        </group>
      ))}
    </>
  );
}
