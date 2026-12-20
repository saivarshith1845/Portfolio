import { type ThreeEvent, useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Points, PointsMaterial, Vector3 } from 'three';
import { smooth, story } from '../story';
import { hoverIf } from './hover';
import { glow } from './paint';
import { PRIZE, PRIZE_RIGHT } from './places';
import { along, patang, rupee, three } from './strokes';

/**
 * Fireworks behind the "3". Some burst into a kite, a 3 or a rupee sign, since
 * the hackathon was about money. Press anywhere in the sky to set one off.
 */

const SPARKS = 170, SHELLS = 6, CLIMB = 0.6, LIFE = 3.1, EVERY = 1.85;
const hues = ['#ffc25e', '#ff5f8f', '#7fe0a8', '#8fc2ff', '#ffe9b8'].map((h) => new Color(h));
const open = () => story.now > 5.25 && story.now < 5.54;

export function Fireworks() {
  const ref = useRef<Points>(null);
  const sim = useMemo(() => {
    const geo = new BufferGeometry(), total = SPARKS * SHELLS;
    geo.setAttribute('position', new BufferAttribute(new Float32Array(total * 3), 3));
    geo.setAttribute('color', new BufferAttribute(new Float32Array(total * 3), 3));
    const ball = Array.from({ length: SPARKS }, (_, k) => {
      const y = 1 - (2 * (k + 0.5)) / SPARKS, r = Math.sqrt(1 - y * y), a = k * 2.39996, f = 1.5 * (0.8 + ((k * 7) % 10) * 0.03);
      return [Math.cos(a) * r * f, y * f, Math.sin(a) * r * f];
    });
    const flat = (s: typeof three) => along(s, SPARKS).map(([x, y], k) => [x * 1.25 + Math.sin(k * 9.1) * 0.025, y * 1.25 + Math.cos(k * 7.7) * 0.025, 0]);
    const kinds = [flat(patang), ball, flat(three), ball, flat(rupee)];
    const mat = new PointsMaterial({ size: 0.78, map: glow(), vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false, fog: false });
    const shells = Array.from({ length: SHELLS }, () => ({ born: -99, at: new Vector3(), from: new Vector3(), hue: 0, kind: 0, size: 1 }));
    return { geo, mat, kinds, shells, next: 0, n: 0, last: 0, seen: 0, t: 0 };
  }, []);

  const fire = (x: number, y: number, z: number, mine: boolean) => {
    const h = sim.shells[(sim.next = (sim.next + 1) % SHELLS)];
    h.born = sim.t;
    h.at.set(x, y, z);
    h.from.set(x - 0.6 + Math.random() * 1.2, y - 7, z);
    h.kind = sim.n % sim.kinds.length;
    h.hue = sim.n % hues.length;
    h.size = (mine ? 1.95 : 1.6) * (story.mobile ? 0.8 : 1);
    sim.n++;
    sim.last = sim.t;
  };
  const anywhere = (mine: boolean) => {
    // either side of the 3, and clear of the words
    const right = sim.n % 2, side = story.mobile ? (right ? 1 : -1) * (1.5 + Math.random() * 0.6) : (right ? 3.8 : -2.6) + Math.random() * 0.5;
    const at = PRIZE.clone().addScaledVector(PRIZE_RIGHT, side);
    fire(at.x + 2, at.y + Math.random() * 1.8 + 0.5, at.z - 3.4, mine);
  };

  useFrame(({ clock }) => {
    const m = ref.current!, t = (sim.t = clock.elapsedTime), s = story.now;
    const show = smooth(5.27, 5.32, s) * (1 - smooth(5.5, 5.55, s));
    if (sim.seen !== story.rockets && show > 0.6) {
      sim.seen = story.rockets;
      anywhere(true);
    }
    m.visible = show > 0.01;
    if (!m.visible) return;
    if (t - sim.last > EVERY) anywhere(false);
    const pos = sim.geo.attributes.position as BufferAttribute, col = sim.geo.attributes.color as BufferAttribute;
    sim.shells.forEach((h, j) => {
      const age = t - h.born, dead = age > LIFE + CLIMB, up = Math.min(1, age / CLIMB), since = age - CLIMB, c = hues[h.hue], pts = sim.kinds[h.kind];
      const grow = h.size * (1 - Math.exp(-4.2 * since)), fade = show * 3.2 * Math.max(0, 1 - since / LIFE) ** 1.3;
      for (let k = 0; k < SPARKS; k++) {
        const i = j * SPARKS + k;
        if (dead) {
          col.setXYZ(i, 0, 0, 0);
          continue;
        }
        if (since < 0) {
          // the climb: a bright head and a trail that thins out behind it
          const q = Math.max(0, up - (k / SPARKS) * 0.16 * (1.3 - up)), e = 1 - (1 - q) ** 2, l = k < 45 ? show * 0.55 * (1 - k / 45) ** 2 : 0;
          pos.setXYZ(i, h.from.x + (h.at.x - h.from.x) * e + Math.sin(k * 5 + t * 9) * 0.03, h.from.y + (h.at.y - h.from.y) * e, h.at.z);
          col.setXYZ(i, l, l * 0.8, l * 0.5);
          continue;
        }
        const p = pts[k], x = p[0] * grow, z = p[2] * grow;
        pos.setXYZ(i, h.at.x + PRIZE_RIGHT.x * x - PRIZE_RIGHT.z * z, h.at.y + p[1] * grow - 0.16 * since * since, h.at.z + PRIZE_RIGHT.z * x + PRIZE_RIGHT.x * z);
        const flash = Math.exp(-since * 7), tw = fade * (0.72 + 0.4 * Math.sin(t * 20 + k * 5));
        col.setXYZ(i, c.r * tw + flash * show, c.g * tw + flash * show, c.b * tw + flash * show);
      }
    });
    pos.needsUpdate = col.needsUpdate = true;
  });

  return (
    <>
      <points ref={ref} geometry={sim.geo} material={sim.mat} frustumCulled={false} />
      <mesh
        position={[PRIZE.x + 2, PRIZE.y, PRIZE.z - 3.4]} rotation={[0, -Math.atan2(PRIZE_RIGHT.z, PRIZE_RIGHT.x), 0]} visible={false}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (!open()) return;
          e.stopPropagation();
          fire(e.point.x, e.point.y, e.point.z, true);
        }}
        {...hoverIf(open)}
      >
        <planeGeometry args={[26, 14]} />
      </mesh>
    </>
  );
}
