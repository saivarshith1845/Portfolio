import { CubeCamera, Float32BufferAttribute, HalfFloatType, LinearFilter, type Mesh, type Object3D, type Scene, ShaderMaterial, Vector3, WebGLCubeRenderTarget, type WebGLRenderer } from 'three';
import { heroKite } from './paint';

/**
 * His sunglasses. They mirror the real scene: the city is photographed once
 * from where he stands, and the kite is drawn on top so it can keep moving.
 */

const vert = /* glsl */ `
varying vec3 vW, vN;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const frag = /* glsl */ `
varying vec3 vW, vN;
uniform samplerCube uEnv; uniform sampler2D uPaper;
uniform vec3 uKite, uHand, uFace; uniform float uTilt, uBright, uReady, uShow;
void main() {
  vec3 V = normalize(vW - cameraPosition), N = normalize(vN);
  vec3 R = reflect(V, N);
  // mirrored front to back, so the glass holds the view behind him
  R = normalize(R - 2.0 * dot(R, uFace) * uFace);
  vec3 env = textureCube(uEnv, R).rgb * uReady + vec3(0.35, 0.45, 0.55) * (1.0 - uReady);
  env = min(env, vec3(1.6));

  // the kite, on a plane facing him
  float far = length(uKite);
  vec3 K = uKite / far, X = normalize(cross(vec3(0.0, 1.0, 0.0), -K)), Y = cross(-K, X);
  float along = dot(R, K);
  float show = uShow * smoothstep(0.1, 0.3, along);
  {
    vec3 off = R * (far / max(along, 0.08)) - uKite;
    vec2 p = vec2(dot(off, X), dot(off, Y));
    vec3 h = uHand - uKite;
    vec2 q = vec2(dot(h, X), dot(h, Y));
    float u = clamp(dot(p, q) / dot(q, q), 0.0, 1.0);
    float d = length(p - q * u - vec2(0.0, -0.22 * 4.0 * u * (1.0 - u)));
    env = mix(env, vec3(1.0, 0.97, 0.88), (1.0 - smoothstep(0.004, 0.004 + fwidth(d) * 1.5, d)) * 0.9 * show);
    float c = cos(uTilt), s = sin(uTilt);
    p = mat2(c, -s, s, c) * p / 1.9;
    float edge = abs(p.x) + abs(p.y) - 0.5;
    float paper = 1.0 - smoothstep(0.0, fwidth(edge) * 1.5, edge);
    env = mix(env, texture2D(uPaper, p + 0.5).rgb * 1.05, paper * show);
    vec2 t = p - vec2(0.0, -0.49);
    float tail = max(abs(t.x) - max(0.0, -t.y) * 0.55, abs(t.y + 0.07) - 0.07);
    env = mix(env, vec3(0.9, 0.42, 0.02), (1.0 - smoothstep(0.0, fwidth(tail) * 1.5, tail)) * show);
  }
  float rim = pow(1.0 - max(dot(-V, N), 0.0), 3.0);
  vec3 col = env * vec3(0.90, 0.95, 1.0) * mix(uBright, 1.0, rim * 0.6) + vec3(0.004, 0.005, 0.009);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** The middle of a lens, measured from his head bone. */
const LENS = new Vector3(0.0605, 0.162, 0.158);

/**
 * Domes the glass more than it really is, so it takes in a wide view. Worked
 * out here because the normals in the file are too coarse to mirror with.
 */
export function dome(m: Mesh) {
  const p = m.geometry.attributes.position, out: number[] = [], v = new Vector3();
  m.updateMatrix();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(m.matrix);
    const s = Math.sign(v.x);
    out.push((v.x - s * LENS.x) * 9 + s * 0.1, (v.y - LENS.y) * 9, 1);
  }
  m.geometry.setAttribute('normal', new Float32BufferAttribute(out, 3));
}

export function makeMirror() {
  const size = Math.min(window.innerWidth, window.innerHeight) < 700 ? 256 : 512;
  const target = new WebGLCubeRenderTarget(size, { type: HalfFloatType, generateMipmaps: false, minFilter: LinearFilter });
  const eye = new CubeCamera(0.3, 240, target);
  const mat = new ShaderMaterial({
    vertexShader: vert, fragmentShader: frag,
    uniforms: {
      uEnv: { value: target.texture }, uPaper: { value: heroKite() },
      uKite: { value: new Vector3(0, 1, -4) }, uHand: { value: new Vector3(0, -1, -1) }, uFace: { value: new Vector3(0, 0, 1) },
      uTilt: { value: 0 }, uBright: { value: 0.4 }, uReady: { value: 0 }, uShow: { value: 1 },
    },
  });
  return {
    mat,
    /** Photograph the surroundings, leaving out anything that moves. */
    capture(gl: WebGLRenderer, scene: Scene, at: Vector3, hide: (Object3D | undefined)[]) {
      const was = hide.map((o) => o?.visible);
      hide.forEach((o) => o && (o.visible = false));
      eye.position.copy(at);
      eye.updateMatrixWorld();
      const shadows = gl.shadowMap.autoUpdate;
      gl.shadowMap.autoUpdate = false;
      eye.update(gl, scene);
      gl.shadowMap.autoUpdate = shadows;
      hide.forEach((o, i) => o && (o.visible = !!was[i]));
      mat.uniforms.uReady.value = 1;
    },
  };
}
