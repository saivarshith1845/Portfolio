import { PerformanceMonitor } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useRef, useState } from 'react';
import { NeutralToneMapping, PerspectiveCamera } from 'three';
import { damp, getUi, lerp, smooth, story } from '../story';
import { Character } from './Character';
import { City } from './City';
import { Flying } from './Flying';
import { Photo } from './Photo';
import { skillX } from './places';
import { Rooftops } from './Rooftops';
import { Sky } from './Sky';
import { cameraTall, cameraWide } from './timeline';

const W: number[] = [], T: number[] = [], K: number[] = [];

function CameraRig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const drift = useRef({ x: 0, y: 0 });
  const follow = useRef(skillX(0));
  useFrame((_, dt) => {
    story.now = Math.abs(story.target - story.now) < 1e-4 ? story.target : damp(story.now, story.target, 7, Math.min(dt, 0.05));
    const s = story.now, aspect = size.width / size.height;
    const tall = 1 - smooth(0.82, 1.25, aspect);
    story.mobile = tall > 0.5;
    cameraWide(s, W);
    cameraTall(s, T);
    for (let i = 0; i < 9; i++) K[i] = lerp(W[i], T[i], tall);

    // on a phone only one skill fits, so follow the one being read
    follow.current = damp(follow.current, skillX(getUi().skill), 4, dt);
    const near = tall * smooth(3.0, 3.14, s) * (1 - smooth(3.84, 3.96, s));
    K[0] = lerp(K[0], follow.current, near);
    K[3] = lerp(K[3], follow.current, near);

    drift.current.x = damp(drift.current.x, story.pointer.x, 2, dt);
    drift.current.y = damp(drift.current.y, story.pointer.y, 2, dt);
    const reach = Math.hypot(K[0] - K[3], K[2] - K[5]) * 0.022;
    const open = 1 - (1 - Math.min(1, story.intro)) ** 3;
    const away = (1 - open) * (1 - Math.min(1, s * 4));
    camera.position.set(K[0] + drift.current.x * reach - away * 0.5, K[1] + drift.current.y * reach * 0.6 + away * 0.5, K[2] + away * 1.4);
    camera.lookAt(K[3], K[4] + away * 0.5, K[5]);
    if (camera.fov !== K[6]) camera.fov = K[6];
    camera.aspect = aspect;
    camera.setViewOffset(size.width, size.height, -K[7] * size.width, K[8] * size.height, size.width, size.height);
  }, -1);
  return null;
}

function Ready({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  useFrame(() => {
    // give shaders and shadow maps a couple of frames before the curtain lifts
    if (++frames.current === 3) onReady();
  });
  return null;
}

export default function World({ onReady }: { onReady: () => void }) {
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const [dpr, setDpr] = useState(Math.min(window.devicePixelRatio, small ? 1.6 : 1.75));
  const [fonts, setFonts] = useState(false);
  useEffect(() => {
    let live = true;
    Promise.race([document.fonts.load('800 80px "Anek Latin Variable"', 'Sai'), new Promise((r) => setTimeout(r, 2500))]).then(() => live && setFonts(true));
    return () => void (live = false);
  }, []);
  if (!fonts) return null;
  return (
    <Canvas
      shadows="soft"
      dpr={dpr}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ near: 0.1, far: 240, fov: 36 }}
      onCreated={({ gl }) => void (gl.toneMapping = NeutralToneMapping)}
      eventSource={document.getElementById('root')!}
      eventPrefix="client"
      aria-hidden
    >
      <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(0.85, d - 0.3))} flipflops={3} />
      <CameraRig />
      <Suspense fallback={null}>
        <Character />
        <Photo />
        <Sky shadowSize={small ? 1024 : 2048} />
        <City count={small ? 260 : 520} />
        <Rooftops />
        <Flying />
        <Ready onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
