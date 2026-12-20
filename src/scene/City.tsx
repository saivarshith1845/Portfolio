import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { BoxGeometry, Color, CylinderGeometry, InstancedMesh, MeshStandardMaterial, Object3D, SphereGeometry, type WebGLProgramParametersWithUniforms } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { smooth, story } from '../story';
import { light } from './timeline';

let seed = 42;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const WALLS = ['#e8d8bd', '#dcc7ae', '#e6c4b0', '#bcd0c6', '#b7c9d6', '#efe6d4', '#d9b9a3', '#cfd6cb', '#e3d3a8', '#c9bfb3'];

/** A block with a parapet, so roofs read from above. Unit size, top at y = 0. */
function blockGeometry() {
  const t = 0.05, h = 0.022;
  const at = (g: BoxGeometry, x: number, y: number, z: number) => g.translate(x, y, z);
  return mergeGeometries([
    at(new BoxGeometry(1, 1, 1), 0, -0.5, 0),
    at(new BoxGeometry(1, h, t), 0, h / 2, 0.5 - t / 2),
    at(new BoxGeometry(1, h, t), 0, h / 2, -0.5 + t / 2),
    at(new BoxGeometry(t, h, 1 - 2 * t), 0.5 - t / 2, h / 2, 0),
    at(new BoxGeometry(t, h, 1 - 2 * t), -0.5 + t / 2, h / 2, 0),
  ])!;
}

const fold = { value: 0 };
const ROLL = 1 / 37; // one over the radius the streets curl round

/**
 * Behind the folding page the city is still rolled up, overhead, and it
 * unrolls to the horizon as the kite gets away. Each building turns as one
 * piece, so nothing on it bends.
 */
function rollUp(s: WebGLProgramParametersWithUniforms) {
  s.uniforms.uFold = fold;
  s.vertexShader = s.vertexShader
    .replace('#include <common>', `#include <common>
      uniform float uFold;
      float rollAngle(float z) { return max(0.0, -15.0 - z) * uFold; }`)
    .replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>
      #ifdef USE_INSTANCING
        float rollZ = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).z;
      #else
        float rollZ = modelMatrix[3].z;
      #endif
      float rollA = rollAngle(rollZ), rc = cos(rollA), rs = sin(rollA);
      vec3 rn = inverseTransformDirection(transformedNormal, viewMatrix);
      rn = vec3(rn.x, rn.y * rc - rn.z * rs, rn.y * rs + rn.z * rc);
      transformedNormal = (viewMatrix * vec4(rn, 0.0)).xyz;`)
    .replace('#include <project_vertex>', `
      vec4 rolled = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        rolled = instanceMatrix * rolled;
      #endif
      rolled = modelMatrix * rolled;
      if (rollA > 0.0) {
        float base = -3.0, h = rolled.y - base, dz = rolled.z - rollZ;
        rolled.y = base + (1.0 - rc) / uFold + h * rc - dz * rs;
        rolled.z = -15.0 - rs / uFold + h * rs + dz * rc;
      }
      vec4 mvPosition = viewMatrix * rolled;
      gl_Position = projectionMatrix * mvPosition;`);
}

/** Windows are drawn in the shader from world position, and light up at night. */
function wallMaterial() {
  const m = new MeshStandardMaterial({ roughness: 0.95 });
  const uniforms = { uNight: { value: 0 } };
  m.onBeforeCompile = (s) => {
    s.uniforms.uNight = uniforms.uNight;
    rollUp(s);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vN; varying float vId;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vW = wp.xyz; vN = normal; vId = fract(instanceMatrix[3].x * 0.371 + instanceMatrix[3].z * 0.717);`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vW; varying vec3 vN; varying float vId; uniform float uNight;
        float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float side = 1.0 - step(0.5, abs(vN.y));
        float along = abs(vN.x) > 0.5 ? vW.z : vW.x;
        vec2 cell = vec2(along / 1.15 + vId * 7.0, vW.y / 1.25);
        vec2 f = fract(cell) - 0.5;
        float px = fwidth(cell.x) + fwidth(cell.y);
        float fade = 1.0 - smoothstep(0.25, 0.9, px);
        float win = side * fade * smoothstep(0.02 + px, 0.0, abs(f.x) - 0.20) * smoothstep(0.02 + px, 0.0, abs(f.y) - 0.26);
        float pick = h21(floor(cell) + floor(vId * 91.0));
        win *= step(0.25, pick);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.42, 0.46, 0.52), win);
        // a chajja (sun shade) over each window, and grime gathering lower down
        diffuseColor.rgb *= 1.0 - 0.18 * side * fade * smoothstep(0.02 + px, 0.0, abs(f.x) - 0.26) * smoothstep(0.02 + px, 0.0, abs(f.y - 0.34) - 0.03);
        diffuseColor.rgb *= mix(1.0, 0.80, side * smoothstep(-1.0, -9.0, vW.y));
        float lit = win * step(0.80, pick) * uNight;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += lit * mix(vec3(1.0, 0.62, 0.25), vec3(1.0, 0.86, 0.62), fract(pick * 17.0)) * 1.1;`);
  };
  return { m, uniforms };
}

function rolling(roughness: number) {
  const m = new MeshStandardMaterial({ roughness });
  m.onBeforeCompile = rollUp;
  return m;
}

export function City({ count }: { count: number }) {
  const blocks = useRef<InstancedMesh>(null);
  const tanks = useRef<InstancedMesh>(null);
  const rooms = useRef<InstancedMesh>(null);
  const geo = useMemo(blockGeometry, []);
  const room = useMemo(() => new BoxGeometry(1, 1, 1).translate(0, 0.5, 0), []);
  const tank = useMemo(() => mergeGeometries([new CylinderGeometry(0.5, 0.5, 0.8, 14).translate(0, 0.55, 0), new SphereGeometry(0.5, 14, 6, 0, 7, 0, 1.2).scale(1, 0.35, 1).translate(0, 0.95, 0)])!, []);
  const { m, uniforms } = useMemo(wallMaterial, []);
  const [roomMat, tankMat] = useMemo(() => [0.95, 0.6].map(rolling), []);

  const layout = useMemo(() => {
    seed = 42;
    const out: { x: number; y: number; z: number; w: number; d: number; c: string }[] = [];
    let row = 0;
    for (let z = -7.5; z > -100 && out.length < count; z -= 4.6 + row * 0.35, row++) {
      const step = 4.4 + row * 0.42;
      for (let x = -38 - row * 4.5; x < 146 + row * 4.5 && out.length < count; x += step * (0.86 + rand() * 0.35)) {
        if (rand() < 0.07) continue;
        const tall = rand() < 0.05 + row * 0.012 ? rand() * 5.5 : 0;
        out.push({
          x, z: z + (rand() - 0.5) * 1.6,
          // keep the sky open behind him at the end
          y: -2.9 + rand() * 2.1 + Math.min(row * 0.1, 1.2) + (x > 92 && x < 122 && z > -56 ? 0 : tall),
          w: step * (0.72 + rand() * 0.2), d: 3.6 + rand() * 1.4 + row * 0.25,
          c: WALLS[Math.floor(rand() * WALLS.length)],
        });
      }
    }
    // a few roofs on the near side, seen when the camera looks down
    for (let x = -14; x < 118; x += 5.4 + rand() * 1.4) out.push({ x, z: 13.5 + rand() * 2, y: -6.4 - rand() * 2.2, w: 4.6, d: 4.6, c: WALLS[Math.floor(rand() * WALLS.length)] });
    return out;
  }, [count]);

  const extras = useMemo(() => {
    seed = 99;
    const near = layout.filter((b) => b.z > -46 && b.z < 0);
    return { tanks: near.filter(() => rand() < 0.62), rooms: near.filter(() => rand() < 0.5) };
  }, [layout]);

  useLayoutEffect(() => {
    const o = new Object3D(), c = new Color();
    seed = 7;
    layout.forEach((b, i) => {
      o.position.set(b.x, b.y, b.z);
      o.scale.set(b.w, 24, b.d);
      o.updateMatrix();
      blocks.current!.setMatrixAt(i, o.matrix);
      blocks.current!.setColorAt(i, c.set(b.c).multiplyScalar(0.9 + rand() * 0.14));
    });
    extras.tanks.forEach((b, i) => {
      o.position.set(b.x + (rand() - 0.5) * b.w * 0.55, b.y, b.z + (rand() - 0.5) * b.d * 0.5);
      o.scale.setScalar(0.85 + rand() * 0.35);
      o.updateMatrix();
      tanks.current!.setMatrixAt(i, o.matrix);
      tanks.current!.setColorAt(i, c.set(rand() < 0.7 ? '#23242b' : '#d9dde0'));
    });
    extras.rooms.forEach((b, i) => {
      o.position.set(b.x - b.w * 0.22, b.y, b.z - b.d * 0.18);
      o.scale.set(b.w * 0.42, 1.5 + rand() * 0.5, b.d * 0.4);
      o.updateMatrix();
      rooms.current!.setMatrixAt(i, o.matrix);
      rooms.current!.setColorAt(i, c.set(b.c).multiplyScalar(1.02));
    });
    for (const r of [blocks, tanks, rooms]) {
      r.current!.instanceMatrix.needsUpdate = true;
      if (r.current!.instanceColor) r.current!.instanceColor.needsUpdate = true;
      r.current!.computeBoundingSphere();
    }
  }, [layout, extras]);

  useFrame(() => {
    uniforms.uNight.value = light.night;
    fold.value = Math.max(1e-5, ROLL * (1 - smooth(0.3, 0.97, story.fold)));
  });

  return (
    <>
      <instancedMesh ref={blocks} args={[geo, m, layout.length]} frustumCulled={false} />
      <instancedMesh ref={rooms} args={[room, roomMat, extras.rooms.length]} frustumCulled={false} />
      <instancedMesh ref={tanks} args={[tank, tankMat, extras.tanks.length]} frustumCulled={false} />
      <Charminar position={[-13, -3.2, -52]} scale={1.5} />
      <Charminar position={[112, -3.2, -60]} scale={1.6} />
    </>
  );
}

/** Four minarets on a square arch: the one silhouette that says Hyderabad. */
function Charminar(props: { position: [number, number, number]; scale: number }) {
  const geo = useMemo(() => {
    const g = [];
    const box = (w: number, h: number, d: number, x: number, y: number, z: number) => g.push(new BoxGeometry(w, h, d).toNonIndexed().translate(x, y, z));
    const cyl = (a: number, b: number, h: number, x: number, y: number, z: number, n = 12) => g.push(new CylinderGeometry(a, b, h, n).toNonIndexed().translate(x, y, z));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      box(0.95, 5, 0.95, sx * 1.62, 2.5, sz * 1.62);
      cyl(0.36, 0.44, 9.4, sx * 2.1, 4.7, sz * 2.1);
      for (const y of [3.4, 5.5, 7.2, 8.7]) cyl(0.56, 0.42, 0.2, sx * 2.1, y, sz * 2.1);
      cyl(0.3, 0.32, 0.7, sx * 2.1, 9.7, sz * 2.1);
      g.push(new SphereGeometry(0.36, 12, 8).toNonIndexed().scale(1, 1.15, 1).translate(sx * 2.1, 10.25, sz * 2.1));
      cyl(0.015, 0.05, 0.7, sx * 2.1, 10.9, sz * 2.1);
    }
    // the four arches, stepped towards a point
    for (let i = 0; i < 7; i++) {
      const y = 3.2 + i * 0.26, w = 0.22 + i * i * 0.026;
      for (const s of [-1, 1]) for (const z of [-1.62, 1.62]) {
        box(w, 0.27, 0.8, s * (1.15 - w / 2), y, z);
        box(0.8, 0.27, w, z, y, s * (1.15 - w / 2));
      }
    }
    box(4.2, 0.7, 4.2, 0, 5.35, 0);
    box(4.4, 0.16, 4.4, 0, 5.75, 0);
    box(3.7, 0.8, 3.7, 0, 6.2, 0);
    box(3.9, 0.12, 3.9, 0, 6.65, 0);
    return mergeGeometries(g)!;
  }, []);
  const mat = useMemo(() => {
    const m = rolling(1);
    m.color.set('#d8c39c');
    return m;
  }, []);
  return (
    <mesh geometry={geo} material={mat} frustumCulled={false} {...props} />
  );
}
