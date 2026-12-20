import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { BackSide, Color, DirectionalLight, Fog, HemisphereLight, Mesh, ShaderMaterial, Vector3 } from 'three';
import { smooth, story } from '../story';
import { characterState } from './Character';
import { hourAt, light, updateLight } from './timeline';

const vert = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
  gl_Position = p.xyww;
}`;

const frag = /* glsl */ `
varying vec3 vDir;
uniform vec3 uTop, uMid, uLow, uSun, uCloud, uDir;
uniform float uDusk, uNight, uDisc, uCloudiness, uTime;
float hash(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
void main() {
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  vec3 col = mix(uLow, uMid, smoothstep(0.0, 0.24, h));
  col = mix(col, uTop, smoothstep(0.16, 0.75, h));
  float s = max(dot(d, normalize(uDir)), 0.0);
  // at sunset the glow belongs to the sun's side of the sky
  float away = 1.0 - smoothstep(-0.2, 0.95, dot(normalize(d.xz + 1e-4), normalize(uDir.xz + 1e-4)));
  col = mix(col, uTop * 1.15, away * uDusk * 0.85);
  col += uSun * (pow(s, 6.0) * 0.16 + pow(s, 42.0) * 0.28) * uDisc;
  // thin streaks of cloud, lit from the sun's side
  vec2 q = vec2(d.x / (h + 0.16), h * 7.5 / (h + 0.22));
  float c = fbm(q * vec2(0.85, 1.9) + vec2(uTime * 0.006, 0.0));
  c = smoothstep(0.50, 0.82, c) * smoothstep(0.015, 0.12, h) * (1.0 - smoothstep(0.42, 0.8, h));
  col = mix(col, uCloud + uSun * pow(s, 8.0) * 0.35 * uDisc, c * 0.62 * uCloudiness);
  col = mix(col, uSun * 1.25 + 0.15, smoothstep(0.99935, 0.99965, s) * uDisc);
  // stars
  vec2 g = vec2(atan(d.x, -d.z) * 46.0, d.y * 62.0);
  vec2 id = floor(g); float r = hash(id);
  float star = smoothstep(0.10, 0.0, length(fract(g) - 0.5 - 0.3 * vec2(hash(id + 3.1) - .5, hash(id + 8.7) - .5))) * step(0.935, r);
  col += vec3(0.85, 0.9, 1.0) * star * (0.55 + 0.45 * sin(uTime * (0.6 + r) + r * 90.0)) * uNight * smoothstep(0.10, 0.4, h) * (1.0 - c);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Sky, sun and fill light. Everything here follows the hour in timeline.ts. */
export function Sky({ shadowSize }: { shadowSize: number }) {
  const { scene } = useThree();
  const dome = useRef<Mesh>(null);
  const sun = useRef<DirectionalLight>(null);
  const fill = useRef<DirectionalLight>(null);
  const hemi = useRef<HemisphereLight>(null);
  const at = useMemo(() => new Vector3(), []);

  const mat = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: vert, fragmentShader: frag, side: BackSide, depthWrite: false, depthTest: true, fog: false,
        uniforms: {
          uTop: { value: light.top }, uMid: { value: light.mid }, uLow: { value: light.low }, uSun: { value: light.sun },
          uCloud: { value: light.cloud }, uDir: { value: light.dir },
          uDusk: { value: 0 }, uNight: { value: 0 }, uDisc: { value: 1 }, uCloudiness: { value: 1 }, uTime: { value: 0 },
        },
      }),
    [],
  );
  useMemo(() => {
    scene.fog = new Fog(new Color(), 10, 100);
  }, [scene]);

  useFrame(({ clock, camera }) => {
    updateLight(story.now);
    mat.uniforms.uNight.value = light.night;
    mat.uniforms.uDusk.value = smooth(3.7, 4.1, hourAt(story.now));
    mat.uniforms.uDisc.value = light.disc;
    mat.uniforms.uCloudiness.value = light.cloudiness;
    mat.uniforms.uTime.value = clock.elapsedTime;
    const fog = scene.fog as Fog;
    fog.color.copy(light.low).lerp(light.mid, 0.35);
    fog.near = light.fogNear;
    fog.far = light.fogFar;

    at.copy(characterState.position);
    if (sun.current && fill.current && hemi.current) {
      sun.current.color.copy(light.sun);
      sun.current.intensity = light.sunPower;
      // snap to whole shadow texels so edges don't swim as he walks
      const step = 16 / shadowSize;
      at.set(Math.round(at.x / step) * step, at.y, at.z);
      sun.current.target.position.copy(at);
      sun.current.target.updateMatrixWorld();
      sun.current.position.copy(at).addScaledVector(light.dir, 30);
      fill.current.color.copy(light.fill);
      fill.current.intensity = light.fillPower;
      fill.current.target.position.copy(at);
      fill.current.target.updateMatrixWorld();
      fill.current.position.set(at.x - 3.5, at.y + 3.2, at.z + 7);
      hemi.current.color.copy(light.sky);
      hemi.current.groundColor.copy(light.ground);
      hemi.current.intensity = light.ambient;
    }
    dome.current?.position.copy(camera.position);
  });

  return (
    <>
      <mesh ref={dome} material={mat} frustumCulled={false} renderOrder={-1}>
        <sphereGeometry args={[1, 48, 32]} />
      </mesh>
      <hemisphereLight ref={hemi} />
      <directionalLight ref={fill} />
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-camera-near={1}
        shadow-camera-far={70}
        shadow-normalBias={0.02}
        shadow-bias={-0.0004}
        shadow-radius={3}
      />
    </>
  );
}
