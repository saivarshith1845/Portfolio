import { useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Bone, BufferAttribute, Color, Group, Matrix4, Mesh, MeshStandardMaterial, Object3D, PointLight, Quaternion, Vector3 } from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clamp, damp, lerp, smooth, story, track } from '../story';
import { homeEnd, skillRoof, skillX, walkHeight } from './places';
import { Reel } from './Reel';
import { dome, makeMirror } from './mirror';
import { light } from './timeline';

const URL = '/models/character.glb';

/** What the rest of the scene needs to know about him, updated every frame. */
export const characterState = {
  position: new Vector3(),
  handL: new Vector3(),
  handR: new Vector3(),
  reel: new Vector3(),
  heading: 0,
  /** Something he should follow with his eyes, and how much. */
  watch: new Vector3(),
  watching: 0,
  kite: new Vector3(),
  kiteTilt: 0,
};

/**
 * Poses. Hands and feet are targets in his own space (metres, facing +Z) that
 * the arms and legs reach for, so poses blend cleanly into one another.
 * Order: heading, lean, twist, head pitch, head yaw, left hand xyz,
 * right hand xyz, sit
 */
type Pose = [s: number, v: number[]];
const FLY = [0.28, -0.05, 0.10, -0.20, 0.10, 0.24, 1.46, 0.34, -0.15, 1.02, 0.30, 0];
const HOLD = [0.0, 0.0, 0.0, 0.0, 0.0, 0.335, 1.36, 0.40, -0.335, 1.36, 0.40, 0];
const LOWER = [0.0, 0.02, 0.0, 0.05, 0.0, 0.32, 0.98, 0.36, -0.32, 0.98, 0.36, 0];
const WALK = [1.3, 0.04, 0.0, -0.04, 0.0, 0.24, 1.02, 0.20, -0.20, 0.98, 0.18, 0];
const LOOK = [0.75, -0.04, 0.1, -0.28, 0.35, 0.26, 1.30, 0.32, -0.17, 1.02, 0.30, 0];
const TIE = [0.35, -0.04, 0.1, -0.26, 0.15, 0.34, 1.72, 0.24, -0.17, 1.02, 0.28, 0];
const UP = [2.5, -0.06, 0.0, -0.34, 0.0, 0.24, 1.46, 0.34, -0.15, 1.02, 0.30, 0];
const GIVE = [-0.2, 0.05, -0.10, 0.0, 0.06, 0.36, 1.74, 0.16, -0.13, 1.20, 0.47, 0];
const REST = [-0.1, 0.0, 0.0, -0.22, 0.0, 0.24, 1.46, 0.32, -0.15, 1.02, 0.30, 0];

const poses: Pose[] = [
  [0, FLY], [0.72, FLY], [0.98, LOWER], [1.2, HOLD], [1.78, HOLD], [1.92, LOWER],
  [2.04, WALK], [2.62, WALK], [2.74, LOOK], [2.98, LOOK],
  [3.04, TIE], [3.9, TIE], [4.02, UP], [5.4, UP], [5.8, REST], [6.02, REST], [6.3, GIVE], [7, GIVE],
];
const poseAt = track(poses);

/** Feet planted on the ground, and a step that follows the distance walked. */
const WALK_FROM = 9.1, WALK_TO = 14.25;

function place(s: number, out: Vector3) {
  if (s < 1.96) return out.set(0, 0, 0);
  if (s < 2.99) {
    const x = lerp(WALK_FROM, WALK_TO, smooth(2.12, 2.7, s) * 0.5 + clamp((s - 2.12) / 0.58) * 0.5);
    return out.set(x, walkHeight(x), 0.25);
  }
  if (s < 5.0) return out.set(skillX(-0.95), skillRoof.y, 0.35);
  return out.set(homeEnd.x, homeEnd.y, 0);
}

const v = () => new Vector3();
const A = v(), B = v(), C = v(), D = v(), E = v(), F = v(), X = v(), Y = v(), Z = v();
const M = new Matrix4(), M2 = new Matrix4(), Q = new Quaternion(), P = new Quaternion();

/** A rotation that carries one direction-and-pole frame on to another. */
function frame(out: Quaternion, dir: Vector3, pole: Vector3, restInv: Matrix4) {
  X.copy(dir).normalize();
  Z.crossVectors(X, pole).normalize();
  Y.crossVectors(Z, X);
  M.makeBasis(X, Y, Z).multiply(restInv);
  return out.setFromRotationMatrix(M);
}

class Limb {
  private l1: number;
  private l2: number;
  private rest1: Matrix4;
  private rest2: Matrix4;
  constructor(private a: Object3D, private b: Object3D, private c: Object3D, pole: Vector3) {
    this.l1 = b.position.length();
    this.l2 = c.position.length();
    const inv = (d: Vector3) => {
      const x = d.clone().normalize(), z = v().crossVectors(x, pole).normalize(), y = v().crossVectors(z, x);
      return new Matrix4().makeBasis(x, y, z).invert();
    };
    this.rest1 = inv(b.position);
    this.rest2 = inv(c.position);
  }
  /** Reach for a world-space target, bending towards the pole direction. */
  solve(target: Vector3, pole: Vector3) {
    this.a.parent!.updateWorldMatrix(true, false);
    A.setFromMatrixPosition(M2.multiplyMatrices(this.a.parent!.matrixWorld, M.makeTranslation(this.a.position)));
    B.subVectors(target, A);
    const d = clamp(B.length(), 0.05, (this.l1 + this.l2) * 0.998);
    B.normalize();
    const cos = clamp((this.l1 * this.l1 + d * d - this.l2 * this.l2) / (2 * this.l1 * d), -1, 1);
    const sin = Math.sqrt(1 - cos * cos);
    C.copy(pole).addScaledVector(B, -pole.dot(B)).normalize();
    D.copy(A).addScaledVector(B, cos * this.l1).addScaledVector(C, sin * this.l1); // the joint
    E.copy(A).addScaledVector(B, d); // the end
    F.subVectors(D, A);
    frame(Q, F, pole, this.rest1);
    this.a.parent!.getWorldQuaternion(P).invert();
    this.a.quaternion.copy(P).multiply(Q);
    F.subVectors(E, D);
    const q2 = frame(new Quaternion(), F, pole, this.rest2);
    this.b.quaternion.copy(Q.invert()).multiply(q2);
  }
}

export function Character() {
  const { scene } = useGLTF(URL, false, false, (l) => l.setMeshoptDecoder(MeshoptDecoder));

  const gl = useThree((s) => s.gl), world = useThree((s) => s.scene);
  const mirror = useMemo(makeMirror, []);

  const rig = useMemo(() => {
    const b = (n: string) => scene.getObjectByName(n) as Bone;
    scene.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      const lens = o.name.startsWith('lens') || m.name.startsWith('lens');
      m.castShadow = !lens;
      m.receiveShadow = !lens;
      m.frustumCulled = false;
      if (m.name === 'mirrors') {
        dome(m);
        m.material = mirror.mat;
      }
      const mat = m.material as MeshStandardMaterial;
      if (mat.name === 'lens') mat.depthWrite = false;
      if (mat.name === 'hair') settle(m);
    });
    b('head').scale.setScalar(1.15);
    const back = new Vector3(0, 0, -1), fwd = new Vector3(0, 0, 1);
    return {
      hips: b('hips'), spine: b('spine'), chest: b('chest'), neck: b('neck'), head: b('head'),
      dark: ['shades', 'rivets', 'mirrors'].map(b), clear: ['glasses', 'lensL', 'lensR'].map(b),
      eyes: [b('eyeL'), b('eyeR')], lids: [b('lidL'), b('lidR')],
      handL: b('handL'), handR: b('handR'),
      armL: new Limb(b('upperArmL'), b('foreArmL'), b('handL'), back),
      armR: new Limb(b('upperArmR'), b('foreArmR'), b('handR'), back),
      legL: new Limb(b('upperLegL'), b('lowerLegL'), b('footL'), fwd),
      legR: new Limb(b('upperLegR'), b('lowerLegR'), b('footR'), fwd),
      footL: b('footL'), footR: b('footR'),
      hipRest: b('hips').position.clone(),
    };
  }, [scene, mirror]);

  const key = useRef<PointLight>(null);
  const root = useMemo(() => new Group(), []);
  useEffect(() => {
    root.add(scene);
    return () => void root.remove(scene);
  }, [root, scene]);

  const live = useMemo(() => ({ blink: 2, gx: 0, gy: 0, pose: [] as number[], pos: v(), reach: 0, frame: 0 }), []);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime, s = story.now;
    const p = poseAt(s, live.pose);
    place(s, live.pos);
    const walking = s > 2.1 && s < 2.72;
    const stride = 0.62;
    const phase = (live.pos.x / stride) * Math.PI;
    const walk = walking ? smooth(2.1, 2.16, s) * (1 - smooth(2.66, 2.72, s)) : 0;

    root.position.copy(live.pos);
    if (walk) root.position.y = lerp(live.pos.y, walkSmooth(live.pos.x), walk);
    root.rotation.y = p[0];
    root.updateMatrixWorld();

    const breathe = Math.sin(t * 1.5) * 0.5 + 0.5;
    const tug = Math.max(0, Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1)) ** 2;
    const bob = walk * Math.abs(Math.cos(phase)) * 0.028;
    rig.hips.position.copy(rig.hipRest);
    rig.hips.position.y += -0.014 - walk * 0.03 + bob;
    rig.hips.position.x += Math.sin(t * 0.55) * 0.008 * (1 - walk);
    rig.hips.rotation.set(0, walk * Math.sin(phase) * 0.09, Math.sin(t * 0.55) * 0.012);
    rig.spine.rotation.set(p[1] * 0.6 + breathe * 0.008, p[2] * 0.5 - walk * Math.sin(phase) * 0.06, 0);
    rig.chest.rotation.set(p[1] * 0.4 - breathe * 0.018 - tug * 0.04, p[2] * 0.5 - walk * Math.sin(phase) * 0.08, 0);

    // he notices the cursor
    live.gx = damp(live.gx, story.pointer.x, 3, dt);
    live.gy = damp(live.gy, story.pointer.y, 3, dt);
    const attend = s > 5.9 || s < 1.9 ? 1 : 0.4;
    rig.neck.rotation.set(p[3] * 0.4, p[4] * 0.4 + live.gx * 0.10 * attend, 0);
    rig.head.rotation.set(p[3] * 0.6 - live.gy * 0.07 * attend + tug * 0.03, p[4] * 0.6 + live.gx * 0.16 * attend, Math.sin(t * 0.43) * 0.02);
    for (const e of rig.eyes) e.rotation.set(-live.gy * 0.12 * attend + p[3] * 0.25, live.gx * 0.22 * attend, 0);

    if (characterState.watching > 0.01) {
      A.copy(characterState.watch);
      root.worldToLocal(A);
      const yaw = clamp(Math.atan2(A.x, A.z), -1.1, 1.1), pitch = clamp(-Math.atan2(A.y - 1.6, Math.hypot(A.x, A.z)), -0.6, 0.3);
      const k = characterState.watching;
      rig.neck.rotation.y = lerp(rig.neck.rotation.y, yaw * 0.35, k);
      rig.head.rotation.y = lerp(rig.head.rotation.y, yaw * 0.5, k);
      rig.head.rotation.x = lerp(rig.head.rotation.x, pitch * 0.7, k);
    }

    live.blink -= dt;
    if (live.blink < -0.16) live.blink = 1.6 + Math.random() * 3.6;
    const shut = live.blink < 0 ? Math.sin((-live.blink / 0.16) * Math.PI) : 0;
    const rest = -0.60 + p[3] * 0.2;
    for (const l of rig.lids) l.rotation.x = lerp(rest, 0.42, shut);

    // hands
    const toWorld = (x: number, y: number, z: number, out: Vector3) => out.set(x, y, z).applyMatrix4(root.matrixWorld);
    const swing = walk * Math.sin(phase);
    const hl = toWorld(p[5], p[6] + breathe * 0.006 - tug * 0.06 * flying(s), p[7] + swing * -0.05 - tug * 0.05 * flying(s), handLTarget);
    rig.armL.solve(hl, pole.set(0.75, -0.55, -0.55).applyQuaternion(root.quaternion));
    const hr = toWorld(p[8], p[9] + breathe * 0.006, p[10] + swing * 0.13, handRTarget);
    rig.armR.solve(hr, pole.set(-0.75, -0.55, -0.55).applyQuaternion(root.quaternion));
    // wrists: level for the paper, curled for the string
    const paper = smooth(0.95, 1.15, s) * (1 - smooth(1.85, 1.95, s));
    const give = smooth(6.05, 6.3, s);
    rig.handL.rotation.set(0, 0.0, lerp(0.15, 0.35, paper));
    rig.handR.rotation.set(0, 0, lerp(lerp(-0.1, -0.35, paper), 0.1, give));

    // legs
    for (const [side, leg, foot] of [[1, rig.legL, rig.footL], [-1, rig.legR, rig.footR]] as const) {
      const ph = phase + (side === 1 ? 0 : Math.PI);
      const fz = walk * Math.cos(ph) * stride * 0.5;
      const lift = walk * Math.max(0, Math.sin(ph)) * 0.10;
      const splay = lerp(0.028, 0, walk);
      toWorld(side * (0.094 + splay), 0.085, fz + side * 0.05 * (1 - walk), footTarget);
      if (walk) footTarget.y = lerp(footTarget.y, walkHeight(footTarget.x) + 0.085, walk) + lift;
      leg.solve(footTarget, pole.set(side * 0.16, 0.05, 1).applyQuaternion(root.quaternion));
      foot.parent!.getWorldQuaternion(P).invert();
      Q.setFromAxisAngle(yAxis, root.rotation.y + side * 0.22 * (1 - walk));
      foot.quaternion.copy(P).multiply(Q);
      foot.rotateX(walk * (lift * 3.2 - Math.max(0, Math.cos(ph)) * 0.18));
    }

    // a soft light of his own, so his face reads against the bright sky
    toWorld(-0.5, 2.15, 1.75, key.current!.position);
    key.current!.color.copy(light.fill).lerp(white, 0.55);
    key.current!.intensity = lerp(3.4, 2.0, light.night);

    root.updateMatrixWorld(true);
    characterState.position.copy(root.position);
    characterState.heading = root.rotation.y;
    rig.handL.localToWorld(characterState.handL.set(0.02, -0.067, 0));
    rig.handR.localToWorld(characterState.handR.set(-0.02, -0.067, 0));

    // he changes his glasses while the projects have your attention
    const sunny = s < 4.5;
    rig.dark.forEach((o) => (o.visible = sunny));
    [...rig.clear, ...rig.eyes, ...rig.lids].forEach((o) => (o.visible = !sunny));
    if (sunny) {
      rig.head.localToWorld(A.set(0, 0.16, 0.12));
      // photograph the city once it has finished unrolling
      if (story.name >= 1 && ++live.frame === 2) mirror.capture(gl, world, A, [root, world.getObjectByName('hero-kite')]);
      const u = mirror.mat.uniforms;
      u.uFace.value.set(0, 0, 1).transformDirection(rig.head.matrixWorld);
      u.uKite.value.subVectors(characterState.kite, A).add(B.set(0, 0, -1.6));
      u.uHand.value.subVectors(characterState.handL, A).add(B.set(0, -0.6, -1.6));
      u.uTilt.value = -characterState.kiteTilt;
      u.uShow.value = s < 0.95 || (s > 2 && s < 2.95) ? 1 : 0;
      u.uBright.value = lerp(0.2, 0.07, smooth(3.3, 4, s));
    }
  });

  return (
    <>
      <pointLight ref={key} distance={4.2} decay={1.2} />
      <primitive object={root} />
      <Reel />
    </>
  );
}

const white = new Color('#ffffff');

/** Ease the hair's shading towards a smooth cap, so the locks read as soft. */
function settle(m: Mesh) {
  const g = m.geometry, pos = g.attributes.position, nor = g.attributes.normal;
  g.computeBoundingSphere();
  const c = g.boundingSphere!.center, out = new Float32Array(pos.count * 3), n = v(), q = v();
  for (let i = 0; i < pos.count; i++) {
    n.fromBufferAttribute(nor, i).normalize();
    q.fromBufferAttribute(pos, i).sub(c).normalize();
    n.lerp(q, 0.12).normalize().toArray(out, i * 3);
  }
  g.setAttribute('normal', new BufferAttribute(out, 3));
}

const pole = v(), handLTarget = v(), handRTarget = v(), footTarget = v(), yAxis = new Vector3(0, 1, 0);
const flying = (s: number) => (s < 0.9 || s > 3.98 ? 1 : 0);

/** The stairs as a ramp, so his body rises smoothly while his feet step. */
function walkSmooth(x: number) {
  let sum = 0;
  for (let i = -3; i <= 3; i++) sum += walkHeight(x + i * 0.07);
  return sum / 7;
}

useGLTF.preload(URL, false, false, (l) => l.setMeshoptDecoder(MeshoptDecoder));
