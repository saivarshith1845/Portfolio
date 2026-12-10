import React, { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

interface SkillItem {
  id: string;
  name: string;
  category: 'PROGRAMMING' | 'DATA' | 'CS FUNDAMENTALS';
  code: string;
  signalBars: number;
  freqMultiplier: number;
}

const SKILLS_LIST: SkillItem[] = [
  { id: 'c', name: 'C', category: 'PROGRAMMING', code: 'DEV_LANG_01 // C', signalBars: 5, freqMultiplier: 1.0 },
  { id: 'python', name: 'Python', category: 'PROGRAMMING', code: 'DEV_LANG_02 // PY', signalBars: 5, freqMultiplier: 1.35 },
  { id: 'java', name: 'Java', category: 'PROGRAMMING', code: 'DEV_LANG_03 // JV', signalBars: 4, freqMultiplier: 1.15 },
  { id: 'sql', name: 'SQL', category: 'DATA', code: 'DEV_DATA_01 // SQL', signalBars: 5, freqMultiplier: 0.85 },
  { id: 'javascript', name: 'JavaScript', category: 'PROGRAMMING', code: 'DEV_LANG_04 // JS', signalBars: 4, freqMultiplier: 1.55 },
  { id: 'dsa', name: 'Data Structures', category: 'CS FUNDAMENTALS', code: 'DEV_CORE_01 // DSA', signalBars: 5, freqMultiplier: 1.75 },
];

export const SkillsSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeSkill, setActiveSkill] = useState<string>('C');
  const activeFreqRef = useRef<number>(1.0);

  useEffect(() => {
    const found = SKILLS_LIST.find((s) => s.name === activeSkill);
    activeFreqRef.current = found?.freqMultiplier ?? 1.0;
  }, [activeSkill]);

  // Retina-sharp, viewport-gated oscilloscope waveform loop
  useEffect(() => {
    const canvas = waveCanvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number | null = null;
    let isVisible = false;
    let width = 600;
    let height = 180;
    let phase = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth || 600;
      height = parent.clientHeight || 180;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (animate: boolean) => {
      if (animate) phase += 0.038 * activeFreqRef.current;
      ctx.clearRect(0, 0, width, height);

      // Subtle architectural scope grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      const centerY = height / 2;
      const mult = activeFreqRef.current;

      // Secondary reference harmonic
      ctx.strokeStyle = 'rgba(245, 245, 245, 0.25)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 3) {
        const y =
          centerY +
          Math.sin(x * 0.024 * mult - phase * 1.3) * 20 +
          Math.cos(x * 0.012 + phase * 0.8) * 10;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Primary Electric Lime signal trace
      ctx.strokeStyle = '#CCFF00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 2) {
        const freq1 = Math.sin(x * 0.02 * mult + phase) * 28;
        const freq2 = Math.cos(x * 0.042 - phase * 0.7) * 12;
        const freq3 = Math.sin(x * 0.008 + phase * 1.1) * 14;
        const y = centerY + freq1 + freq2 + freq3;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    const render = () => {
      if (!isVisible) {
        animId = null;
        return;
      }
      drawFrame(true);
      animId = requestAnimationFrame(render);
    };

    resize();
    drawFrame(false);

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? false;
        if (isVisible && !prefersReducedMotion && animId === null) {
          animId = requestAnimationFrame(render);
        } else if (!isVisible && animId !== null) {
          cancelAnimationFrame(animId);
          animId = null;
        }
      },
      { threshold: 0.05 }
    );

    observer.observe(section);
    window.addEventListener('resize', resize);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', resize);
      if (animId !== null) cancelAnimationFrame(animId);
    };
  }, []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        sectionRef.current,
        { opacity: 0, y: 28 },
        {
          opacity: 1,
          y: 0,
          duration: 0.85,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 82%',
            toggleActions: 'play none none none',
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const currentSkillObj = SKILLS_LIST.find((s) => s.name === activeSkill) ?? SKILLS_LIST[0];

  return (
    <section
      id="skills"
      ref={sectionRef}
      className="relative w-full min-h-screen bg-[#080808] text-[#F5F5F5] py-24 sm:py-32 px-5 sm:px-10 lg:px-12 overflow-hidden flex flex-col justify-center border-t border-[#262626] bg-architectural-grid"
    >
      <div className="relative z-10 w-full max-w-7xl mx-auto space-y-12">
        {/* Top Section Marker */}
        <div className="w-full pb-4 border-b border-[#262626] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 bg-[#CCFF00]" />
            <span className="font-mono text-[11px] tracking-[0.28em] text-[#CCFF00] uppercase font-semibold">
              03 / SKILLS
            </span>
          </div>
          <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.24em] text-[#999999] uppercase">
            TECHNICAL CAPABILITIES
          </span>
        </div>

        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <h2 className="font-syne text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#F5F5F5] tracking-tight uppercase leading-[0.95]">
            TECHNICAL{' '}
            <span className="font-serif-italic font-normal italic text-[#CCFF00] lowercase text-5xl sm:text-6xl lg:text-7xl">
              capabilities
            </span>
          </h2>
          <p className="font-mono text-xs text-[#999999] tracking-[0.22em] uppercase">
            CORE LANGUAGES &amp; DATA MANAGEMENT
          </p>
        </div>

        {/* Two-Column Matrix + Telemetry Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* LEFT: Language Matrix */}
          <div className="lg:col-span-6 space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#262626] text-[10px] font-mono text-[#999999] tracking-[0.22em] uppercase">
              <span>01 // LANGUAGE MATRIX</span>
              <span>SIGNAL LEVEL</span>
            </div>

            <div className="divide-y divide-[#262626] border border-[#262626] bg-[#111111]">
              {SKILLS_LIST.map((skill, idx) => {
                const isActive = activeSkill === skill.name;
                return (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => setActiveSkill(skill.name)}
                    data-cursor="hover"
                    className={`w-full text-left group p-4 sm:p-5 transition-colors duration-200 cursor-pointer flex items-center justify-between ${
                      isActive
                        ? 'bg-[#CCFF00] text-[#080808]'
                        : 'bg-[#111111] text-[#F5F5F5] hover:bg-[#171717]'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <span
                        className={`font-mono text-xs font-bold ${
                          isActive ? 'text-[#080808]' : 'text-[#CCFF00]'
                        }`}
                      >
                        0{idx + 1}
                      </span>
                      <div>
                        <h3 className="font-syne text-lg sm:text-xl font-bold tracking-tight uppercase">
                          {skill.name}
                        </h3>
                        <span
                          className={`font-mono text-[10px] uppercase tracking-wider block ${
                            isActive ? 'text-[#080808]/75' : 'text-[#999999]'
                          }`}
                        >
                          {skill.code}
                        </span>
                      </div>
                    </div>

                    {/* Signal Intensity Meter */}
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      {Array.from({ length: 5 }).map((_, barIdx) => (
                        <div
                          key={barIdx}
                          className={`w-1.5 h-5 transition-colors duration-200 ${
                            barIdx < skill.signalBars
                              ? isActive
                                ? 'bg-[#080808]'
                                : 'bg-[#CCFF00]'
                              : isActive
                                ? 'bg-[#080808]/20'
                                : 'bg-[#262626]'
                          }`}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Categories & Oscilloscope */}
          <div className="lg:col-span-6 space-y-6">
            {/* Technical Profile */}
            <div className="p-6 border border-[#262626] bg-[#111111] space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-[#262626] font-mono text-[11px] tracking-[0.22em] uppercase">
                <span className="text-[#F5F5F5]">02 // TECHNICAL PROFILE</span>
                <span className="text-[#CCFF00]">SYS_ACTIVE</span>
              </div>

              {/* PROGRAMMING */}
              <div className="space-y-2.5">
                <span className="block font-mono text-[10px] tracking-[0.24em] text-[#999999] uppercase">
                  PROGRAMMING
                </span>
                <div className="flex flex-wrap gap-2">
                  {['C', 'Python', 'Java', 'JavaScript'].map((lang) => {
                    const selected = activeSkill === lang;
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setActiveSkill(lang)}
                        data-cursor="hover"
                        className={`px-3.5 py-1.5 text-xs font-mono font-semibold uppercase border transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#CCFF00] bg-[#CCFF00] text-[#080808]'
                            : 'border-[#262626] bg-[#080808] text-[#F5F5F5] hover:border-[#CCFF00]/60'
                        }`}
                      >
                        {lang}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* DATA */}
              <div className="space-y-2.5 pt-4 border-t border-[#262626]">
                <span className="block font-mono text-[10px] tracking-[0.24em] text-[#999999] uppercase">
                  DATA
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveSkill('SQL')}
                    data-cursor="hover"
                    className={`px-3.5 py-1.5 text-xs font-mono font-semibold uppercase border transition-colors cursor-pointer ${
                      activeSkill === 'SQL'
                        ? 'border-[#CCFF00] bg-[#CCFF00] text-[#080808]'
                        : 'border-[#262626] bg-[#080808] text-[#F5F5F5] hover:border-[#CCFF00]/60'
                    }`}
                  >
                    SQL
                  </button>
                </div>
              </div>

              {/* CS FUNDAMENTALS */}
              <div className="space-y-2.5 pt-4 border-t border-[#262626]">
                <span className="block font-mono text-[10px] tracking-[0.24em] text-[#999999] uppercase">
                  COMPUTER SCIENCE FUNDAMENTALS
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveSkill('Data Structures')}
                    data-cursor="hover"
                    className={`px-3.5 py-1.5 text-xs font-mono font-semibold uppercase border transition-colors cursor-pointer ${
                      activeSkill === 'Data Structures'
                        ? 'border-[#CCFF00] bg-[#CCFF00] text-[#080808]'
                        : 'border-[#262626] bg-[#080808] text-[#F5F5F5] hover:border-[#CCFF00]/60'
                    }`}
                  >
                    Data Structures
                  </button>
                </div>
              </div>
            </div>

            {/* Oscilloscope Scope */}
            <div className="p-6 border border-[#262626] bg-[#111111] space-y-4">
              <div className="flex items-center justify-between font-mono text-[11px] tracking-[0.2em] uppercase">
                <span className="text-[#F5F5F5]">03 // SIGNAL OSCILLOSCOPE</span>
                <span className="text-[#CCFF00]">
                  {currentSkillObj.freqMultiplier.toFixed(2)}x HARMONIC
                </span>
              </div>

              <div className="relative w-full h-44 border border-[#262626] bg-[#080808] overflow-hidden">
                <canvas ref={waveCanvasRef} className="w-full h-full block" />
                <div className="absolute top-2.5 left-3 font-mono text-[10px] text-[#999999] tracking-wider uppercase bg-[#080808]/90 px-2 py-0.5 border border-[#262626]">
                  TARGET: <span className="text-[#CCFF00] font-semibold">{activeSkill}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
