import { useEffect, useRef } from 'react';

interface Tilt3DOptions {
  maxTiltDeg?: number;
  perspective?: number;
  scale?: number;
}

/**
 * Hardware-accelerated 3D tilt + specular sheen position using one damped rAF loop.
 * Disabled automatically on coarse (touch) pointers and reduced-motion preferences.
 */
export function useTilt3D<T extends HTMLElement>({
  maxTiltDeg = 4,
  perspective = 1200,
  scale = 1,
}: Tilt3DOptions = {}) {
  const ref = useRef<T>(null);
  const sheenRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) return;

    let targetRx = 0;
    let targetRy = 0;
    let targetScale = 1;
    let currRx = 0;
    let currRy = 0;
    let currScale = 1;
    let sheenX = 50;
    let sheenY = 50;
    let sheenOpacity = 0;
    let targetSheenOpacity = 0;
    let rafId: number | null = null;
    let lastTime = performance.now();

    const applyTransform = () => {
      el.style.transform = `perspective(${perspective}px) rotateX(${currRx.toFixed(3)}deg) rotateY(${currRy.toFixed(3)}deg) scale3d(${currScale.toFixed(4)}, ${currScale.toFixed(4)}, 1)`;
      if (sheenRef.current) {
        sheenRef.current.style.opacity = sheenOpacity.toFixed(3);
        sheenRef.current.style.background = `radial-gradient(520px circle at ${sheenX.toFixed(1)}% ${sheenY.toFixed(1)}%, rgba(204, 255, 0, 0.075), rgba(245, 245, 245, 0.025) 45%, transparent 72%)`;
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const ease = 1 - Math.exp(-dt * 10);
      currRx += (targetRx - currRx) * ease;
      currRy += (targetRy - currRy) * ease;
      currScale += (targetScale - currScale) * ease;
      sheenOpacity += (targetSheenOpacity - sheenOpacity) * ease;

      applyTransform();

      const settled =
        Math.abs(targetRx - currRx) < 0.01 &&
        Math.abs(targetRy - currRy) < 0.01 &&
        Math.abs(targetScale - currScale) < 0.0005 &&
        Math.abs(targetSheenOpacity - sheenOpacity) < 0.005;

      if (!settled) {
        rafId = requestAnimationFrame(tick);
      } else {
        currRx = targetRx;
        currRy = targetRy;
        currScale = targetScale;
        sheenOpacity = targetSheenOpacity;
        applyTransform();
        rafId = null;
      }
    };

    const startLoop = () => {
      if (rafId === null) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

      targetRy = (px - 0.5) * 2 * maxTiltDeg;
      targetRx = (0.5 - py) * 2 * maxTiltDeg;
      targetScale = scale;
      sheenX = px * 100;
      sheenY = py * 100;
      targetSheenOpacity = 1;

      startLoop();
    };

    const handlePointerLeave = () => {
      targetRx = 0;
      targetRy = 0;
      targetScale = 1;
      targetSheenOpacity = 0;
      startLoop();
    };

    el.addEventListener('pointermove', handlePointerMove, { passive: true });
    el.addEventListener('pointerleave', handlePointerLeave);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      el.removeEventListener('pointermove', handlePointerMove);
      el.removeEventListener('pointerleave', handlePointerLeave);
      el.style.transform = '';
    };
  }, [maxTiltDeg, perspective, scale]);

  return { ref, sheenRef };
}
