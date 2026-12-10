import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface CinematicIntroProps {
  onComplete: () => void;
}

export const CinematicIntro: React.FC<CinematicIntroProps> = ({ onComplete }) => {
  const [stage, setStage] = useState<number>(0); // 0: monogram, 1: identity, 2: exit
  const [progress, setProgress] = useState<number>(0);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      onComplete();
      return;
    }

    const start = performance.now();
    const duration = 1750;
    let rafId: number;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);
      if (elapsed < duration) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    const t1 = setTimeout(() => setStage(1), 450);
    const t2 = setTimeout(() => setStage(2), 1850);
    const t3 = setTimeout(() => onComplete(), 2400);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        onComplete();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onComplete]);

  return (
    <AnimatePresence>
      {stage < 2 && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{
            y: '-100%',
            transition: { duration: 0.65, ease: [0.76, 0, 0.24, 1] },
          }}
          className="fixed inset-0 z-50 flex flex-col justify-between bg-[#080808] text-[#F5F5F5] p-6 sm:p-10 lg:p-12 overflow-hidden select-none border-b border-[#262626]"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between border-b border-[#262626] pb-4">
            <span className="font-mono text-[11px] tracking-[0.25em] text-[#999999] uppercase">
              PORTFOLIO // 2026
            </span>
            <span className="font-mono text-[11px] tracking-[0.25em] text-[#CCFF00] tabular-nums">
              {String(progress).padStart(3, '0')}%
            </span>
          </div>

          {/* Center Sequence */}
          <div className="my-auto flex flex-col items-center text-center">
            <div className="w-16 h-16 mb-8 flex items-center justify-center border border-[#262626] bg-[#111111]">
              <svg viewBox="0 0 100 100" className="w-10 h-10 fill-none">
                <motion.path
                  d="M 65 28 C 65 18, 35 18, 35 34 C 35 50, 65 50, 65 66 C 65 82, 35 82, 35 72"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                  stroke="#F5F5F5"
                  strokeWidth="4"
                  strokeLinecap="square"
                />
                <motion.path
                  d="M 25 35 L 50 80 L 75 35"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.85, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                  stroke="#CCFF00"
                  strokeWidth="4"
                  strokeLinecap="square"
                />
              </svg>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: stage >= 1 ? 1 : 0, y: stage >= 1 ? 0 : 14 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-3"
            >
              <h1 className="font-syne text-2xl sm:text-4xl lg:text-5xl tracking-[0.22em] font-extrabold text-[#F5F5F5] uppercase">
                SAI VARSHITH
              </h1>
              <p className="font-mono text-[11px] sm:text-xs tracking-[0.3em] text-[#999999] uppercase">
                CSE <span className="text-[#CCFF00]">·</span> DATA SCIENCE <span className="text-[#CCFF00]">·</span> WEB
              </p>
            </motion.div>
          </div>

          {/* Bottom Progress Rule & Skip */}
          <div className="space-y-4">
            <div className="w-full h-px bg-[#262626] relative overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-[#CCFF00] transition-[width] duration-75 ease-linear"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] tracking-[0.22em] text-[#999999] uppercase">
                BUILD // LEARN // GROW
              </span>
              <button
                onClick={onComplete}
                className="font-mono text-[10px] tracking-[0.25em] uppercase text-[#F5F5F5] hover:text-[#CCFF00] transition-colors cursor-pointer"
              >
                SKIP INTRO [ ↵ ]
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
