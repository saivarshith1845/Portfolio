import React, { useEffect, useRef } from 'react';

type CursorMode = 'default' | 'interactive' | 'portrait' | 'accent' | 'project';

export const CustomCursor: React.FC = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  const dotWrapRef = useRef<HTMLDivElement>(null);
  const ringWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!finePointer || reducedMotion) return;

    const root = rootRef.current;
    const dotWrap = dotWrapRef.current;
    const ringWrap = ringWrapRef.current;
    if (!root || !dotWrap || !ringWrap) return;

    document.documentElement.classList.add('custom-cursor-active');

    let targetX = 0;
    let targetY = 0;
    let ringX = 0;
    let ringY = 0;
    let initialized = false;
    let visible = false;
    let currentMode: CursorMode = 'default';
    let rafId: number | null = null;
    let lastTime = performance.now();

    const applyDotTransform = (x: number, y: number) => {
      dotWrap.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };

    const applyRingTransform = (x: number, y: number) => {
      ringWrap.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };

    const setVisible = (next: boolean) => {
      if (visible === next) return;
      visible = next;
      root.dataset.visible = next ? 'true' : 'false';
    };

    const resolveMode = (target: EventTarget | null): CursorMode => {
      if (!(target instanceof Element)) return 'default';
      if (target.closest('[data-cursor="project"]')) return 'project';
      if (target.closest('[data-cursor="portrait"], #portrait-card')) return 'portrait';
      if (target.closest('[data-cursor="accent"]')) return 'accent';
      if (
        target.closest('a, button, [role="button"], input, select, textarea, [data-cursor="hover"]')
      ) {
        return 'interactive';
      }
      return 'default';
    };

    const updateMode = (target: EventTarget | null) => {
      const nextMode = resolveMode(target);
      if (nextMode !== currentMode) {
        currentMode = nextMode;
        root.dataset.mode = nextMode;
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Exact 1:1 tracking for inner dot
      applyDotTransform(targetX, targetY);

      // Frame-rate independent smooth easing for outer ring & contextual pill
      const ease = 1 - Math.exp(-dt * 20);
      ringX += (targetX - ringX) * ease;
      ringY += (targetY - ringY) * ease;

      if (Math.abs(targetX - ringX) < 0.05 && Math.abs(targetY - ringY) < 0.05) {
        ringX = targetX;
        ringY = targetY;
      }

      applyRingTransform(ringX, ringY);

      if (visible) {
        rafId = requestAnimationFrame(tick);
      } else {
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

      targetX = e.clientX;
      targetY = e.clientY;

      // Snap both dot and ring on first move or re-entry so it never flies in from (0, 0)
      if (!initialized || !visible) {
        initialized = true;
        ringX = targetX;
        ringY = targetY;
        applyDotTransform(targetX, targetY);
        applyRingTransform(ringX, ringY);
        setVisible(true);
      }

      updateMode(e.target);
      startLoop();
    };

    const handlePointerOver = (e: PointerEvent) => {
      updateMode(e.target);
    };

    const handlePointerLeaveWindow = (e: MouseEvent) => {
      if (!e.relatedTarget) {
        setVisible(false);
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      }
    };

    const handleWindowBlur = () => {
      setVisible(false);
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerover', handlePointerOver, { passive: true });
    document.addEventListener('mouseout', handlePointerLeaveWindow, { passive: true });
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      document.documentElement.classList.remove('custom-cursor-active');
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerover', handlePointerOver);
      document.removeEventListener('mouseout', handlePointerLeaveWindow);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, []);

  if (
    typeof window !== 'undefined' &&
    (!window.matchMedia('(pointer: fine)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  ) {
    return null;
  }

  return (
    <div
      ref={rootRef}
      data-visible="false"
      data-mode="default"
      aria-hidden="true"
      className="custom-cursor-root pointer-events-none fixed inset-0 z-50 transition-opacity duration-200"
    >
      {/* Outer Ring + Project Pill Position Wrapper (ONLY translate3d, NO CSS transform transition) */}
      <div
        ref={ringWrapRef}
        className="fixed top-0 left-0 pointer-events-none will-change-transform"
        style={{ transform: 'translate3d(-100px, -100px, 0)' }}
      >
        <div className="cursor-ring-visual w-7 h-7 -ml-3.5 -mt-3.5 rounded-full border border-[rgba(245,245,245,0.4)]" />
        <div className="cursor-pill-visual absolute top-0 left-0 px-3 py-1 bg-[#CCFF00] text-[#080808] font-mono text-[10px] font-bold tracking-[0.18em] uppercase whitespace-nowrap">
          VIEW ↗
        </div>
      </div>

      {/* Inner Dot Position Wrapper (Exact 1:1 translate3d tracking, zero delay) */}
      <div
        ref={dotWrapRef}
        className="fixed top-0 left-0 pointer-events-none will-change-transform"
        style={{ transform: 'translate3d(-100px, -100px, 0)' }}
      >
        <div className="cursor-dot-visual w-1.5 h-1.5 -ml-[3px] -mt-[3px] bg-[#CCFF00] rounded-full" />
      </div>
    </div>
  );
};
