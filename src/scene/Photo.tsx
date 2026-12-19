import { useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Color, DoubleSide, LinearMipmapLinearFilter, Mesh, PlaneGeometry, SRGBColorSpace, ShaderMaterial } from 'three';
import { smooth, story } from '../story';
import { characterState } from './Character';
import { PINK } from './paint';

const vert = /* glsl */ `
varying vec2 vUv; uniform float uTime, uStill;
void main() {
  vUv = uv;
  vec3 p = position;
  p.z += -0.07 * (uv.x - .5) * (uv.x - .5) * 4.0 + 0.07;
  float loose = smoothstep(.35, 1.0, abs(uv.y - .45) * 2.0);
  p.z += sin(uv.x * 7.0 + uTime * 2.1 + uv.y * 4.0) * 0.007 * loose * (1.0 - uStill);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const frag = /* glsl */ `
varying vec2 vUv; uniform sampler2D uPhoto; uniform float uReveal; uniform vec3 uPink;
float hash(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
void main() {
  // photo sits inside a narrow paper margin
  vec2 m = vec2(0.030, 0.0235);
  vec2 uv = (vUv - m) / (1.0 - 2.0 * m);
  float fibre = noise(vUv * vec2(240.0, 26.0)) * .5 + noise(vUv * vec2(30.0, 300.0)) * .5;
  vec2 e = min(uv, 1.0 - uv) * vec2(0.77, 1.0);
  float inside = smoothstep(0.0, 0.045, min(e.x, e.y) + (fibre - .5) * 0.02);

  // the reveal spreads from his face outwards
  float d = distance(uv * vec2(0.77, 1.0), vec2(0.385, 0.64));
  float k = smoothstep(0.0, 0.42, uReveal * 1.45 - d * 0.95 + (fibre - .5) * 0.06);

  // before it, only his shadow falls through the paper
  float lum = 0.0;
  for (int i = 0; i < 13; i++) {
    float a = float(i) * 2.4, r = 0.052 * sqrt(float(i) / 13.0);
    vec2 o = vec2(cos(a) * 1.3, sin(a)) * r;
    lum += dot(texture2D(uPhoto, clamp(uv + o, 0.0, 1.0), 2.5).rgb, vec3(.30, .59, .11));
  }
  lum /= 13.0;
  vec3 lit = uPink * (0.95 + 0.55 * exp(-dot(vUv - vec2(.5, .66), vUv - vec2(.5, .66)) * 5.0)) + vec3(.20, .07, .02);
  vec3 paper = lit * mix(0.42, 1.12, smoothstep(0.004, 0.10, lum)) * (0.93 + 0.14 * fibre);
  vec3 col = mix(paper, texture2D(uPhoto, clamp(uv, 0.0, 1.0)).rgb, k);
  col += vec3(1.0, .72, .42) * 0.22 * k * (1.0 - k) * 4.0;

  vec3 rim = uPink * 1.1 * (0.92 + 0.13 * fibre);
  col = mix(rim, col, inside);
  gl_FragColor = vec4(gl_FrontFacing ? col : rim * .7, 1.0);
  #include <colorspace_fragment>
}`;

/**
 * Sai's real photograph. He holds a sheet of kite paper up to the sun, his
 * shadow shows through it, and the shadow sharpens into the photo.
 */
export function Photo() {
  const ref = useRef<Mesh>(null);
  const map = useTexture('/images/sai-varshith.webp');
  const geo = useMemo(() => new PlaneGeometry(0.74, 0.74 * (1427 / 1102), 24, 24), []);
  const mat = useMemo(() => {
    map.colorSpace = SRGBColorSpace;
    map.generateMipmaps = true;
    map.minFilter = LinearMipmapLinearFilter;
    map.anisotropy = 8;
    map.needsUpdate = true;
    return new ShaderMaterial({
      vertexShader: vert, fragmentShader: frag, side: DoubleSide, toneMapped: false,
      uniforms: { uPhoto: { value: map }, uReveal: { value: 0 }, uTime: { value: 0 }, uStill: { value: 0 }, uPink: { value: new Color(PINK) } },
    });
  }, [map]);

  useFrame(({ clock }) => {
    const s = story.now, m = ref.current;
    if (!m) return;
    m.visible = s > 0.84 && s < 1.97;
    if (!m.visible) return;
    mat.uniforms.uTime.value = clock.elapsedTime;
    mat.uniforms.uReveal.value = smooth(1.06, 1.34, s);
    const { handL, handR } = characterState;
    m.position.set((handL.x + handR.x) / 2, (handL.y + handR.y) / 2 + 0.17, (handL.z + handR.z) / 2 - 0.045);
    const open = smooth(0.84, 1.0, s) * (1 - smooth(1.86, 1.97, s));
    m.scale.set(1, Math.max(0.02, open), 1);
    m.rotation.set(-0.02, 0, 0);
  });
  return <mesh ref={ref} geometry={geo} material={mat} frustumCulled={false} castShadow={false} />;
}
