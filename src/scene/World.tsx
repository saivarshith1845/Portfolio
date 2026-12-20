import { PerformanceMonitor } from '@react-three/drei';
import { Canvas, useFrame, useThree, events as pointerEvents } from '@react-three/fiber';
import { Suspense, useEffect, useRef, useState } from 'react';
import { NeutralToneMapping, PerspectiveCamera, Vector3 } from 'three';
import { damp, gazing, getUi, lerp, smooth, story } from '../story';
import { Character } from './Character';
import { City } from './City';
import { Flying } from './Flying';
import { Photo } from './Photo';
import { skillX } from './places';
import { Rooftops } from './Rooftops';
import { Sky } from './Sky';
import { cameraTall, cameraWide } from './timeline';

const W: number[] = [], T: number[] = [], K: number[] = [];
const eye = new Vector3(), look = new Vector3(), fightEye = new Vector3(), fightLook = new Vector3();

function CameraRig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const drift = useRef({ x: 0, y: 0 });
  const follow = useRef(skillX(0));
  useFrame(({ clock }, dt) => {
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
    eye.set(K[0] + drift.current.x * reach, K[1] + drift.current.y * reach * 0.6, K[2]);
    look.set(K[3], K[4], K[5]);
    // while the page folds, the camera comes down out of the sky behind it
    const high = (1 - smooth(0.2, 1, story.fold)) * (s < 1 ? 1 : 0);
    eye.y += high * 3.4;
    eye.z += high * 3;
    look.y += high * 1.6;
    // for the launch and the kite fight it stands back and looks up
    const f = Math.max(smooth(0, 1, story.fight), gazing()), slide = 1 - f;
    if (f > 0) {
      eye.lerp(fightEye.set(drift.current.x * 0.5, 2.2, 10), f);
      look.lerp(fightLook.set(drift.current.x * 0.4, lerp(5.3, 6.2, tall), -6), f);
      K[6] = lerp(K[6], lerp(46, 58, tall), f);
    }
    if (story.shake > 0.01) {
      story.shake *= Math.exp(-9 * dt);
      eye.x += Math.sin(clock.elapsedTime * 70) * story.shake * 0.05;
      eye.y += Math.cos(clock.elapsedTime * 83) * story.shake * 0.05;
    }
    camera.position.copy(eye);
    camera.lookAt(look);
    camera.layers.enable(1);
    if (camera.fov !== K[6]) camera.fov = K[6];
    camera.aspect = aspect;
    camera.setViewOffset(size.width, size.height, -K[7] * slide * size.width, K[8] * slide * size.height, size.width, size.height);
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

/**
 * The scene listens on the whole page, so a press on a button or link would
 * also reach whatever is in the sky behind it. Those are left out.
 */
let onControl = false;
const note = (e: Event) => void (onControl = e.target instanceof Element && !!e.target.closest('a, button, summary, dialog'));
for (const type of ['pointermove', 'pointerdown', 'pointerup', 'click']) document.addEventListener(type, note, { capture: true, passive: true });
const sceneEvents: typeof pointerEvents = (store) => ({ ...pointerEvents(store), filter: (hits) => (onControl ? [] : hits) });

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
      events={sceneEvents}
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
