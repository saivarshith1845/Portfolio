import { BufferGeometry, CanvasTexture, CubicBezierCurve3, DoubleSide, Float32BufferAttribute, Mesh, type PerspectiveCamera, Quaternion, SRGBColorSpace, ShaderMaterial, Texture, Vector3, Vector4 } from 'three';
import { printed } from '../print';
import { clamp, lerp, smooth } from '../story';

/**
 * The launch. The site arrives as a flat sheet of paper, the size of the
 * window. Its four corners fold in to the middle, which turns any page into a
 * diamond, and the back of the sheet is printed with the kite. Then it flies.
 */

const vert = /* glsl */ `
attribute vec2 aDir; attribute float aFlap;
uniform vec4 uTurn;
varying vec2 vFlat, vFold; varying vec3 vN; varying float vFlap;
void main() {
  const float H = 0.70710678;
  vec3 p = position, n = vec3(0.0, 0.0, 1.0);
  vFlat = vFold = p.xy;
  vFlap = aFlap;
  if (aFlap > -0.5) {
    float turn = max(1e-4, aFlap < 0.5 ? uTurn.x : aFlap < 1.5 ? uTurn.y : aFlap < 2.5 ? uTurn.z : uTurn.w);
    vec2 d = aDir * H;
    float q = dot(p.xy, d) - H;                       // how far past the crease
    vec2 base = p.xy - d * q;
    // it starts as a soft curl and ends as a sharp fold
    float soft = mix(0.42, 0.002, smoothstep(0.3, 3.1, turn));
    float R = soft / turn, a = min(q, soft) / R, rest = max(q - soft, 0.0);
    p = vec3(base + d * (R * sin(a) + rest * cos(turn)), R * (1.0 - cos(a)) + rest * sin(turn) + 0.0015 * (aFlap + 1.0) * smoothstep(2.0, 3.1, turn));
    n = vec3(-d * sin(a), cos(a));
    vFold = base - d * q;
  }
  vN = n;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const frag = /* glsl */ `
varying vec2 vFlat, vFold; varying vec3 vN; varying float vFlap;
uniform sampler2D uKite, uPage; uniform vec3 uInk; uniform vec4 uTurn; uniform float uCrease, uOpacity, uBlank;
void main() {
  vec3 n = normalize(vN);
  float face = dot(n, normalize(vec3(-0.35, 0.45, 0.82))) / 0.82;
  vec3 col;
  if (gl_FrontFacing) {
    col = texture2D(uPage, vFlat * 0.5 + 0.5).rgb;
    float edge = abs(vFlat.x) + abs(vFlat.y) - 1.0;
    if (vFlap < -0.5) {
      // once it is covered, nothing printed should show through the seams
      col = mix(col, vec3(1.0, 0.92, 0.79), uBlank);
      // the corners cast soft shade on the sheet as they come over
      vec4 near = vec4(1.0 - vFlat.x - vFlat.y, 1.0 + vFlat.x + vFlat.y, 1.0 - vFlat.x + vFlat.y, 1.0 + vFlat.x - vFlat.y);
      vec4 s = sin(uTurn) * exp(-near * 1.6);
      col *= 1.0 - 0.22 * max(max(s.x, s.y), max(s.z, s.w));
    } else col *= clamp(0.55 + 0.45 * face, 0.5, 1.06);
    float dash = step(0.5, fract(vFlat.x * 34.0));
    float line = 1.0 - smoothstep(0.0, fwidth(edge) * 1.3, abs(edge));
    col = mix(col, uInk, line * dash * 0.32 * uCrease);
  } else {
    col = texture2D(uKite, vFold * 0.5 + 0.5).rgb * clamp(0.5 + 0.48 * abs(face), 0.45, 1.0);
  }
  gl_FragColor = vec4(col, uOpacity);
  #include <colorspace_fragment>
}`;

function sheet() {
  const pos: number[] = [], dir: number[] = [], flap: number[] = [];
  const tri = (a: number[], b: number[], c: number[], d: number[], f: number) => {
    const ccw = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
    for (const p of ccw ? [a, b, c] : [a, c, b]) {
      pos.push(p[0], p[1], 0);
      dir.push(...d);
      flap.push(f);
    }
  };
  tri([1, 0], [0, 1], [-1, 0], [0, 0], -1);
  tri([-1, 0], [0, -1], [1, 0], [0, 0], -1);
  const n = 18;
  // corners in the order they fold
  [[1, 1], [-1, -1], [1, -1], [-1, 1]].forEach(([sx, sy], f) => {
    // rows run from the crease out to the corner
    const at = (i: number, j: number) => {
      const k = i / n, w = 1 - k, u = i === n ? 0 : j / (n - i);
      return [sx * (w * u + k), sy * (w * (1 - u) + k)];
    };
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n - i; j++) {
        tri(at(i, j), at(i, j + 1), at(i + 1, j), [sx, sy], f);
        if (j < n - i - 1) tri(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), [sx, sy], f);
      }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('aDir', new Float32BufferAttribute(dir, 2));
  g.setAttribute('aFlap', new Float32BufferAttribute(flap, 1));
  return g;
}

export interface Pose {
  pos: Vector3;
  quat: Quaternion;
  size: number;
}

const fold = (a: number, t: number) => {
  // a push, a hesitation at the top, then it falls shut with a tiny bounce
  const k = clamp((t - a) / 0.2);
  return Math.PI * (k < 1 ? smooth(0, 1, k) * (1 + 0.05 * Math.sin(k * Math.PI)) : 1);
};

export function makePage(kite: Texture) {
  const uniforms = {
    uKite: { value: kite }, uTurn: { value: new Vector4() }, uCrease: { value: 1 }, uOpacity: { value: 1 }, uBlank: { value: 0 },
    uPage: { value: null as Texture | null }, uInk: { value: new Vector3(0.004, 0.004, 0.007) },
  };
  let version = 0;
  const mesh = new Mesh(sheet(), new ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms, side: DoubleSide, transparent: true }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 20;
  mesh.visible = false;
  const mid = new Vector3(), right = new Vector3(), up = new Vector3(), turn = new Quaternion(), zAxis = new Vector3(0, 0, 1);
  const path = new CubicBezierCurve3();

  return {
    mesh,
    /** Lays the sheet out at time k (0 to 1). Returns true once the real kite should take over. */
    update(k: number, cover: number, camera: PerspectiveCamera, home: Pose, out: Pose) {
      if (version !== printed.version && printed.canvas) {
        version = printed.version;
        uniforms.uPage.value?.dispose();
        const t = new CanvasTexture(printed.canvas);
        t.colorSpace = SRGBColorSpace;
        t.anisotropy = 8;
        uniforms.uPage.value = t;
      }
      mesh.visible = k < 1;
      if (k >= 1) return false;
      uniforms.uTurn.value.set(fold(0.07, k), fold(0.16, k), fold(0.25, k), fold(0.33, k));
      uniforms.uCrease.value = 1 - smooth(0.02, 0.12, k);
      uniforms.uOpacity.value = cover;
      uniforms.uBlank.value = smooth(0.42, 0.5, k);

      camera.updateMatrixWorld();
      const D = 0.6;
      const at = (x: number, y: number, v: Vector3) => {
        v.set(x, y, 0.5).applyMatrix4(camera.projectionMatrixInverse);
        return v.multiplyScalar(-D / v.z);
      };
      at(0, 0, mid); at(1, 0, right).sub(mid); at(0, 1, up).sub(mid);
      // square up, then go
      const trim = smooth(0.52, 0.7, k), go = smooth(0.58, 1, k);
      const half = Math.min(right.x, up.y);
      const sx = lerp(right.x * 1.0006, half * 0.8, trim), sy = lerp(up.y * 1.0006, half * 0.8, trim);
      camera.localToWorld(mid);

      const back = new Vector3(0, 0, 1).applyQuaternion(camera.quaternion), side = new Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      // a narrow window has less sky to swing through
      const swing = clamp(camera.aspect / 1.6, 0.18, 1);
      path.v0.copy(mid);
      path.v1.copy(mid).addScaledVector(back, -3.2).addScaledVector(side, -2.2 * swing).add(new Vector3(0, -0.7, 0));
      path.v2.copy(home.pos).add(new Vector3(-3.4 * swing, -2.2 * swing, 1.6));
      path.v3.copy(home.pos);
      path.getPoint(go, out.pos);
      out.quat.copy(camera.quaternion).slerp(home.quat, go);
      out.quat.multiply(turn.setFromAxisAngle(zAxis, -Math.PI * 2 * smooth(0.6, 0.98, k) + 0.12 * Math.sin(k * 60) * go * (1 - go)));
      out.size = lerp(half * 0.8 * 2, home.size, go ** 0.8);
      const swap = go > 0.16;
      mesh.visible = !swap;
      mesh.position.copy(out.pos);
      mesh.quaternion.copy(out.quat);
      const grow = out.size / (half * 1.6);
      mesh.scale.set(sx * grow, sy * grow, lerp(up.y, half, 0.5) * grow);
      return swap;
    },
  };
}
