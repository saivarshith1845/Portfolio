import type { ThreeElements } from '@react-three/fiber';
import { forwardRef, useMemo } from 'react';
import { BufferGeometry, CatmullRomCurve3, DoubleSide, Float32BufferAttribute, Group, MeshStandardMaterial, Texture, TubeGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const BOW = 0.16;
const depth = (x: number, y: number) => -BOW * x * x * 1.6 - 0.02 * Math.cos(y * 3);

/** A patang, one unit from point to point, bowed back along its cross-spar. */
function paperGeometry() {
  const n = 14;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= n; j++) {
      const a = i / n, b = j / n;
      let x = (a - b) * 0.5;
      const y = (a + b) * 0.5 - 0.5;
      // the upper edges bow out a little under tension
      const top = Math.max(0, y) * (1 - 2 * Math.abs(x) - 2 * Math.max(0, y));
      x *= 1 + top * 0.15;
      pos.push(x, y, depth(x, y));
      uv.push(x + 0.5, y + 0.5);
    }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const k = i * (n + 1) + j;
      idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function sticksGeometry() {
  const spine = new CatmullRomCurve3([-0.5, -0.2, 0.2, 0.5].map((y) => new Vector3(0, y, depth(0, y) - 0.008)));
  const bow = new CatmullRomCurve3(
    [-0.5, -0.25, 0, 0.25, 0.5].map((x) => new Vector3(x, 0.20 * (1 - 4 * x * x) , depth(x, 0.1) - 0.010)),
  );
  return mergeGeometries([new TubeGeometry(spine, 10, 0.0055, 5), new TubeGeometry(bow, 18, 0.0045, 5)])!;
}

function tailGeometry() {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute([0, -0.45, -0.03, -0.075, -0.59, -0.035, 0.075, -0.59, -0.035], 3));
  g.setAttribute('uv', new Float32BufferAttribute([0.5, 1, 0, 0, 1, 0], 2));
  g.computeVertexNormals();
  return g;
}

let shared: { paper: BufferGeometry; sticks: BufferGeometry; tail: BufferGeometry; wood: MeshStandardMaterial } | null = null;
const parts = () =>
  (shared ??= { paper: paperGeometry(), sticks: sticksGeometry(), tail: tailGeometry(), wood: new MeshStandardMaterial({ color: '#b3854f', roughness: 0.7 }) });

type Props = Omit<ThreeElements['group'], 'ref'> & {
  map: Texture;
  tail: string;
  /** Light passing through the paper. */
  glow?: number;
};

export const Kite = forwardRef<Group, Props>(function Kite({ map, tail, glow = 0.3, ...rest }, ref) {
  const p = parts();
  const mat = useMemo(
    () => new MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: glow, roughness: 0.62, side: DoubleSide }),
    [map, glow],
  );
  const tailMat = useMemo(() => new MeshStandardMaterial({ color: tail, emissive: tail, emissiveIntensity: glow * 0.8, roughness: 0.7, side: DoubleSide }), [tail, glow]);
  return (
    <group ref={ref} {...rest}>
      <mesh geometry={p.paper} material={mat} castShadow name="paper" />
      <mesh geometry={p.tail} material={tailMat} castShadow />
      <mesh geometry={p.sticks} material={p.wood} />
    </group>
  );
});
