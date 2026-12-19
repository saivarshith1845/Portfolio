import { useMemo } from 'react';
import { BoxGeometry, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, MeshStandardMaterial, Path, Shape, SphereGeometry, Texture, TubeGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GREEN, INK, PINK, plaster, yearSign } from './paint';
import { LINE_Y, YEAR_HALF, homeEnd, skillRoof, years } from './places';

/** Gathers coloured boxes and turns into one mesh, textured by world position. */
class Builder {
  private parts: BufferGeometry[] = [];
  add(g: BufferGeometry, color: string, at: [number, number, number] = [0, 0, 0], turn = 0) {
    const n = g.index ? g.toNonIndexed() : g;
    if (turn) n.rotateY(turn);
    n.translate(...at);
    const c = new Color(color), count = n.attributes.position.count;
    const pos = n.attributes.position, nor = n.attributes.normal;
    const col = new Float32Array(count * 3), uv = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      c.toArray(col, i * 3);
      const ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i));
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (ay >= ax && ay >= az) uv.set([x, z], i * 2);
      else if (ax >= az) uv.set([z, y], i * 2);
      else uv.set([x, y], i * 2);
    }
    const out = new BufferGeometry();
    out.setAttribute('position', pos);
    out.setAttribute('normal', nor);
    out.setAttribute('color', new Float32BufferAttribute(col, 3));
    out.setAttribute('uv', new Float32BufferAttribute(uv.map((u) => u / 3.2), 2));
    this.parts.push(out);
    return this;
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: string, turn = 0) {
    return this.add(new BoxGeometry(w, h, d), color, [x, y + h / 2, z], turn);
  }
  rod(a: Vector3, b: Vector3, r: number, color: string) {
    return this.add(new TubeGeometry(new CatmullRomCurve3([a, b]), 1, r, 7), color);
  }
  build() {
    return mergeGeometries(this.parts)!;
  }
}

const WHITE = '#efe7d8', FLOOR = '#d8c9b2', TRIM = '#c9b79d', CONCRETE = '#b3ada3', STEEL = '#8a5a44';

/** Pierced blocks (jaali) set into a parapet. */
function jaali(b: Builder, x0: number, x1: number, y: number, z: number, color: string) {
  const s = 0.3, n = Math.floor((x1 - x0) / s), off = x0 + (x1 - x0 - n * s) / 2 + s / 2;
  const shape = new Shape().moveTo(-s / 2, 0).lineTo(s / 2, 0).lineTo(s / 2, s).lineTo(-s / 2, s).closePath();
  const r = s * 0.15;
  for (const [cx, cy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const p = new Path();
    p.absarc((cx * s) / 4.4, s / 2 + (cy * s) / 4.4, r, 0, Math.PI * 2, true);
    shape.holes.push(p);
  }
  const g = new ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: false, curveSegments: 5 });
  for (let i = 0; i < n; i++) b.add(g.clone(), color, [off + i * s, y, z - 0.05]);
}

function tank(b: Builder, x: number, y: number, z: number, r = 0.62) {
  const pts: Vector2[] = [];
  pts.push(new Vector2(0, 0), new Vector2(r, 0));
  for (let i = 0; i <= 24; i++) pts.push(new Vector2(r * (1 + 0.022 * Math.sign(Math.sin(i * 1.05))), 0.05 + i * r * 0.075));
  pts.push(new Vector2(r * 0.86, r * 2.05), new Vector2(r * 0.42, r * 2.25), new Vector2(r * 0.36, r * 2.25), new Vector2(r * 0.36, r * 2.38), new Vector2(0, r * 2.4));
  b.add(new LatheGeometry(pts, 28), '#22232a', [x, y, z]);
}

function pot(b: Builder, x: number, y: number, z: number, s: number, leaf: string, seed: number) {
  b.add(new CylinderGeometry(0.15 * s, 0.11 * s, 0.24 * s, 14), '#b5603f', [x, y + 0.12 * s, z]);
  b.add(new CylinderGeometry(0.165 * s, 0.165 * s, 0.045 * s, 14), '#c06d4a', [x, y + 0.235 * s, z]);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4 + seed, r = (0.05 + 0.13 * Math.sqrt(i / 26)) * s, h = (0.34 + 0.26 * Math.abs(Math.sin(i * 1.7 + seed))) * s;
    b.add(new SphereGeometry(0.055 * s, 6, 5).scale(1, 0.62, 1).rotateZ(Math.cos(a) * 0.5).rotateX(Math.sin(a) * 0.5), i % 3 ? leaf : '#5d9b58', [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r]);
  }
}

/** A roof people live on: parapet, tank, washing line, plants. */
function homeRoof(b: Builder, cx: number, y: number, night: boolean) {
  b.box(9, 12, 7.2, cx, y - 12, -0.4, '#e9d9bd');
  b.box(9.2, 0.12, 7.4, cx, y - 0.34, -0.4, TRIM);
  b.box(8.96, 0.05, 7.16, cx, y - 0.05, -0.4, FLOOR);
  // back parapet, with the pierced band you see the city through
  const z = -3.9;
  b.box(9, 0.24, 0.16, cx, y, z, WHITE);
  jaali(b, cx - 4.3, cx + 4.3, y + 0.24, z, WHITE);
  b.box(9, 0.11, 0.24, cx, y + 0.54, z, TRIM);
  for (const px of [-4.4, -1.47, 1.47, 4.4]) b.box(0.22, 0.6, 0.22, cx + px, y, z, WHITE);
  for (const s of [-1, 1]) {
    b.box(0.16, 0.54, 7.2, cx + s * 4.42, y, -0.4, WHITE);
    b.box(0.24, 0.1, 7.2, cx + s * 4.42, y + 0.54, -0.4, TRIM);
  }
  if (!night) {
    // the desk he really uses: a stool, a laptop and a glass of chai
    b.box(0.62, 0.05, 0.44, cx + 1.75, y + 0.5, -2.1, '#b98a55');
    for (const [lx, lz] of [[-0.26, -0.17], [0.26, -0.17], [-0.26, 0.17], [0.26, 0.17]]) b.box(0.05, 0.5, 0.05, cx + 1.75 + lx, y, -2.1 + lz, '#a3764a');
    b.add(new BoxGeometry(0.34, 0.014, 0.24), '#8f959d', [cx + 1.7, y + 0.558, -2.08], 0.25);
    b.add(new BoxGeometry(0.34, 0.22, 0.012).rotateX(-0.28), '#4c525c', [cx + 1.672, y + 0.665, -2.215], 0.25);
    b.add(new CylinderGeometry(0.032, 0.026, 0.085, 12), '#b5733c', [cx + 1.96, y + 0.593, -1.98]);
    pot(b, cx + 3.9, y, -3.3, 1.35, '#3f7a46', 0.4);
    pot(b, cx + 3.3, y, -3.45, 1.0, '#4f8a4f', 2.2);
    pot(b, cx + 4.0, y, -2.6, 0.9, '#37703f', 4.0);
  } else {
    pot(b, cx - 3.6, y, -3.3, 1.25, '#3f7a46', 1.4);
    pot(b, cx + 3.8, y, -3.2, 1.1, '#4f8a4f', 3.2);
    tank(b, cx + 3.1, y, -2.7, 0.55);
    b.box(1.6, 0.42, 0.5, cx - 2.3, y, -2.6, '#b98a55');
  }
}

/** One building per year of the degree. The last two aren't finished. */
function yearBlock(b: Builder, i: number) {
  const { x, y, color } = years[i], w = YEAR_HALF * 2, d = 3.4, z = -0.3, front = z + d / 2;
  if (i < 2) {
    b.box(w, 14, d, x, y - 14, z, color);
    b.box(w + 0.16, 0.1, d + 0.16, x, y - 0.1, z, WHITE);
    b.box(w - 0.02, 0.02, d - 0.02, x, y, z, FLOOR);
    b.box(w, 0.42, 0.12, x, y, z - d / 2 + 0.06, WHITE);
    b.box(w, 0.07, 0.18, x, y + 0.42, z - d / 2 + 0.06, TRIM);
    // windows below the sign
    for (const s of [-0.95, 0, 0.95]) {
      b.box(0.56, 0.8, 0.05, x + s, y - 3.75, front, '#5d7480');
      b.box(0.72, 0.06, 0.26, x + s, y - 2.9, front + 0.1, WHITE);
    }
    pot(b, x + (i ? 1.25 : -1.25), y, z - 1.1, 1.0, '#3f7a46', i * 3);
    if (i === 1) {
      b.box(0.5, 0.42, 0.42, x + 0.6, y, z - 1.1, '#b98a55');
      b.add(new BoxGeometry(0.3, 0.014, 0.21), '#8f959d', [x + 0.6, y + 0.43, z - 1.06]);
      b.add(new BoxGeometry(0.3, 0.2, 0.012).rotateX(-0.28), '#4c525c', [x + 0.6, y + 0.53, z - 1.19]);
    }
    return;
  }
  // frame only: columns, slabs, and the steel left waiting for the next pour
  const floors = 5, gap = 2.15;
  for (let f = 0; f < floors; f++) {
    const fy = y - f * gap;
    if (i === 3 && f === 0) {
      // the top slab isn't poured yet: just the shuttering and its props
      for (let k = 0; k < 6; k++) b.box(0.07, 0.07, d, x - w / 2 + 0.2 + k * ((w - 0.4) / 5), fy - 0.18, z, '#b98a55');
    } else b.box(w, 0.17, d, x, fy - 0.17, z, CONCRETE);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.24, gap, 0.24, x + sx * (w / 2 - 0.16), fy - gap, z + sz * (d / 2 - 0.16), CONCRETE);
    if (f > (i === 2 ? 1 : 2)) b.box(w - 0.4, gap - 0.16, 0.12, x, fy - gap, front - 0.22, '#b0644a');
  }
  if (i === 2) b.box(w * 0.5, 0.9, 0.12, x - 0.6, y - gap, front - 0.22, '#b0644a');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const [dx, dz] of [[-0.07, -0.07], [0.07, -0.07], [-0.07, 0.07], [0.07, 0.07]]) {
    const px = x + sx * (w / 2 - 0.16) + dx, pz = z + sz * (d / 2 - 0.16) + dz;
    b.rod(new Vector3(px, y - 0.1, pz), new Vector3(px + dx * 0.35, y + 0.62 + 0.14 * Math.sin(px * 40), pz), 0.013, STEEL);
  }
  // bamboo scaffolding
  const bam = '#c49a5c', sx0 = x - w / 2 - 0.1, sx1 = x + w / 2 + 0.1, sz = front + 0.42;
  for (let k = 0; k < 4; k++) {
    const px = sx0 + (k * (sx1 - sx0)) / 3;
    b.rod(new Vector3(px, y - 11, sz), new Vector3(px + 0.04 * Math.sin(k * 9), y + (i === 3 ? 0.9 : 0.3) + 0.15 * Math.sin(k * 5), sz), 0.03, bam);
  }
  for (let k = 0; k < 5; k++) b.rod(new Vector3(sx0 - 0.2, y - 0.5 - k * 1.5, sz + 0.04), new Vector3(sx1 + 0.2, y - 0.46 - k * 1.5, sz + 0.04), 0.026, bam);
  b.rod(new Vector3(sx0, y - 6.5, sz + 0.07), new Vector3(sx1, y - 2, sz + 0.07), 0.024, bam);
}

function steps(b: Builder) {
  const a = years[0], c = years[1], from = a.x + YEAR_HALF, to = c.x - YEAR_HALF, n = 5;
  for (let i = 0; i < n; i++) {
    const w = (to - from) / n, top = a.y + ((c.y - a.y) * (i + 1)) / n;
    b.box(w + 0.01, top - (a.y - 0.9), 1.1, from + w * (i + 0.5), a.y - 0.9, 0.25, i % 2 ? '#e4d9c6' : WHITE);
  }
  // a ladder from where he is now to what comes next
  const bam = '#c49a5c', x0 = c.x + 1.1, x1 = years[2].x - YEAR_HALF + 0.1;
  for (const z of [0.0, 0.46]) b.rod(new Vector3(x0, c.y, z), new Vector3(x1 + 0.35, years[2].y + 0.75, z), 0.028, bam);
  for (let k = 1; k < 7; k++) {
    const t = k / 7.4, x = x0 + (x1 + 0.35 - x0) * t, y = c.y + (years[2].y + 0.75 - c.y) * t;
    b.rod(new Vector3(x, y, -0.04), new Vector3(x, y, 0.5), 0.02, bam);
  }
}

function skillTerrace(b: Builder) {
  const { x, y, halfX, halfZ } = skillRoof;
  b.box(halfX * 2, 14, halfZ * 2, x, y - 14, -0.3, '#e6cdb9');
  b.box(halfX * 2 + 0.2, 0.12, halfZ * 2 + 0.2, x, y - 0.34, -0.3, WHITE);
  b.box(halfX * 2 - 0.04, 0.05, halfZ * 2 - 0.04, x, y - 0.05, -0.3, '#dccdb6');
  const z = -0.3 - halfZ + 0.1;
  b.box(halfX * 2, 0.24, 0.16, x, y, z, WHITE);
  jaali(b, x - halfX + 0.2, x + halfX - 0.2, y + 0.24, z, WHITE);
  b.box(halfX * 2, 0.1, 0.24, x, y + 0.54, z, TRIM);
  for (const s of [-1, 1]) {
    b.box(0.16, 0.54, halfZ * 2, x + s * (halfX - 0.08), y, -0.3, WHITE);
    b.rod(new Vector3(x + s * 4.05, y, 0), new Vector3(x + s * 4.05, LINE_Y + 0.12, 0), 0.04, '#c49a5c');
    b.add(new CylinderGeometry(0.2, 0.22, 0.3, 16), '#8d9aa0', [x + s * 4.05, y + 0.15, 0]);
  }
  pot(b, x + 3.6, y, -2.2, 1.2, '#3f7a46', 1);
  pot(b, x - 3.7, y, -2.25, 1.0, '#4f8a4f', 2);
}

export function Rooftops() {
  const { geo, mat } = useMemo(() => {
    const b = new Builder();
    homeRoof(b, 0, 0, false);
    homeRoof(b, homeEnd.x, homeEnd.y, true);
    years.forEach((_, i) => yearBlock(b, i));
    steps(b);
    skillTerrace(b);
    const mat = new MeshStandardMaterial({ vertexColors: true, map: plaster(1.3), roughness: 0.94, side: DoubleSide });
    return { geo: b.build(), mat };
  }, []);
  return (
    <>
      <mesh geometry={geo} material={mat} castShadow receiveShadow />
      <Signs />
      <Washing />
    </>
  );
}

const SIGNS: [string, string, string, string, boolean][] = [
  ['1', 'First year', PINK, '#f7f0e2', true],
  ['2', 'Second year', INK, '#f2a900', true],
  ['3', 'Third year', '#fff6e2', '', false],
  ['4', 'Fourth year', '#fff6e2', '', false],
];

function Signs() {
  const maps = useMemo(() => SIGNS.map((s) => yearSign(...s)), []);
  return (
    <>
      {years.map((y, i) => (
        <Sign key={y.x} map={maps[i]} position={[y.x, y.y - 1.45, -0.3 + 1.7 + (i < 2 ? 0.012 : 0.5)]} solid={i < 2} />
      ))}
    </>
  );
}

function Sign({ map, position, solid }: { map: Texture; position: [number, number, number]; solid: boolean }) {
  return (
    <group position={position}>
      {!solid && (
        <mesh position={[0, 0, -0.01]} castShadow receiveShadow>
          <planeGeometry args={[2.9, 2.12]} />
          <meshStandardMaterial color={GREEN} roughness={0.95} side={DoubleSide} />
        </mesh>
      )}
      <mesh receiveShadow>
        <planeGeometry args={[2.8, 2.1]} />
        <meshStandardMaterial map={map} transparent roughness={0.95} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
    </group>
  );
}

/** A few clothes on the home roof's line. */
function Washing() {
  const items = useMemo(() => {
    const cloth = (w: number, h: number, k: number) => {
      const pos: number[] = [], idx: number[] = [], n = 14, m = 8;
      for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
        const u = i / n, v = j / m;
        pos.push((u - 0.5) * w, -v * h, Math.sin(u * 13 + k) * 0.035 * (0.3 + v) + Math.sin(u * 5 + k * 2) * 0.05 * v + 0.10 * v * v);
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
        const a = i * (m + 1) + j;
        idx.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1);
      }
      const g = new BufferGeometry();
      g.setAttribute('position', new Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };
    return [
      { g: cloth(0.9, 0.95, 1), x: 2.35, c: '#f2e6d0' },
      { g: cloth(0.6, 0.62, 4), x: 3.28, c: '#1f7a4d' },
      { g: cloth(0.42, 0.5, 8), x: 3.95, c: '#f2a900' },
    ];
  }, []);
  return (
    <group position={[0, 1.95, -3.2]}>
      {[1.7, 4.3].map((x) => (
        <mesh key={x} position={[x, -0.95, 0]} castShadow>
          <cylinderGeometry args={[0.022, 0.026, 2.0, 8]} />
          <meshStandardMaterial color="#8d8f93" roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
      <mesh position={[3, 0.01, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.005, 0.005, 2.6, 5]} />
        <meshStandardMaterial color="#5c5f66" />
      </mesh>
      {items.map((i) => (
        <mesh key={i.x} geometry={i.g} position={[i.x, 0, 0]} castShadow>
          <meshStandardMaterial color={i.c} emissive={i.c} emissiveIntensity={0.12} roughness={0.95} side={DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}
