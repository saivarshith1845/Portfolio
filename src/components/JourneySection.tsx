import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Trophy } from 'lucide-react';
import { useTilt3D } from '../hooks/useTilt3D';

export const JourneySection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const bgTextRef = useRef<HTMLDivElement>(null);
  const timelineWrapRef = useRef<HTMLDivElement>(null);
  const timelineProgressRef = useRef<HTMLDivElement>(null);

  const entryFinathonRef = useRef<HTMLDivElement>(null);
  const { ref: finathonTiltRef, sheenRef: finathonSheenRef } = useTilt3D<HTMLElement>({
    maxTiltDeg: 2.2,
    perspective: 1400,
  });
  const entrySihRef = useRef<HTMLDivElement>(null);
  const entry2025Ref = useRef<HTMLDivElement>(null);
  const entry2026Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      if (bgTextRef.current) {
        gsap.fromTo(
          bgTextRef.current,
          { y: -50 },
          {
            y: 50,
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1.2,
            },
          }
        );
      }

      if (timelineWrapRef.current && timelineProgressRef.current) {
        gsap.fromTo(
          timelineProgressRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: timelineWrapRef.current,
              start: 'top 75%',
              end: 'bottom 80%',
              scrub: true,
            },
          }
        );
      }

      [entryFinathonRef.current, entrySihRef.current, entry2025Ref.current, entry2026Ref.current].forEach(
        (entry) => {
          if (!entry) return;
          gsap.fromTo(
            entry,
            { opacity: 0, y: 30 },
            {
              opacity: 1,
              y: 0,
              duration: 0.8,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: entry,
                start: 'top 84%',
                toggleActions: 'play none none none',
              },
            }
          );
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="journey"
      ref={sectionRef}
      className="relative w-full min-h-screen bg-transparent text-[#F5F5F5] py-24 sm:py-32 px-5 sm:px-10 lg:px-12 overflow-hidden border-t border-[#262626]"
    >
      {/* Faint Oversized Background Typography */}
      <div
        ref={bgTextRef}
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 overflow-hidden select-none"
      >
        <span className="font-syne text-[20vw] font-extrabold text-stroke-subtle uppercase tracking-tighter whitespace-nowrap">
          MILESTONES
        </span>
      </div>

      <div className="relative z-10 w-full max-w-7xl mx-auto">
        {/* Top Section Marker */}
        <div className="w-full mb-14 sm:mb-20 pb-4 border-b border-[#262626] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 bg-[#CCFF00]" />
            <span className="font-mono text-[11px] tracking-[0.28em] text-[#CCFF00] uppercase font-semibold">
              05 / HACKATHONS &amp; JOURNEY
            </span>
          </div>
          <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.24em] text-[#999999] uppercase">
            CHRONOLOGICAL TIMELINE
          </span>
        </div>

        {/* Chronological Timeline Spine */}
        <div ref={timelineWrapRef} className="relative pl-6 sm:pl-10 space-y-14 sm:space-y-20">
          {/* Base Spine Track */}
          <div
            aria-hidden="true"
            className="absolute left-0 top-2 bottom-2 w-px bg-[#262626]"
          />
          {/* Scroll-Scrubbed Electric Lime Progress Spine */}
          <div
            ref={timelineProgressRef}
            aria-hidden="true"
            className="absolute left-0 top-2 bottom-2 w-px bg-[#CCFF00] origin-top will-change-transform"
          />

          {/* ============================================================ */}
          {/* ENTRY 1: FINATHON (FEATURED ACHIEVEMENT - 3RD PLACE WINNER)  */}
          {/* ============================================================ */}
          <div ref={entryFinathonRef} className="relative">
            {/* Timeline Node */}
            <span
              aria-hidden="true"
              className="absolute -left-[29px] sm:-left-[45px] top-6 w-2.5 h-2.5 bg-[#CCFF00] ring-4 ring-[#080808]"
            />

            <article
              ref={finathonTiltRef}
              className="relative w-full bg-[#111111]/95 border border-[#262626] hover:border-[#CCFF00]/70 transition-colors duration-300 [transform-style:preserve-3d] will-change-transform"
            >
              <div
                ref={finathonSheenRef}
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none opacity-0 z-0"
              />
              {/* Top Lime Accent Hairline */}
              <div className="relative z-10 h-[2px] w-full bg-[#CCFF00]" />

              {/* Header Row */}
              <div className="relative z-10 px-6 sm:px-10 py-6 border-b border-[#262626] flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 bg-[#CCFF00]" />
                  <span className="font-mono text-xs tracking-[0.26em] text-[#F5F5F5] uppercase font-semibold">
                    FINATHON // FINANCIAL TECHNOLOGY
                  </span>
                </div>

                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#CCFF00] text-[#080808] font-mono font-bold text-[11px] tracking-[0.18em] uppercase">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>3RD PLACE WINNER</span>
                </div>
              </div>

              {/* 3-Column Metrics Bar */}
              <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#262626] border-b border-[#262626] bg-[#080808]">
                <div className="px-6 sm:px-10 py-4 flex items-baseline justify-between sm:block">
                  <span className="font-mono text-[10px] tracking-[0.22em] text-[#999999] uppercase block">
                    DURATION
                  </span>
                  <span className="font-syne text-lg sm:text-xl font-extrabold text-[#F5F5F5] mt-0.5 block">
                    36-HOUR CHALLENGE
                  </span>
                </div>
                <div className="px-6 sm:px-10 py-4 flex items-baseline justify-between sm:block">
                  <span className="font-mono text-[10px] tracking-[0.22em] text-[#999999] uppercase block">
                    SCALE
                  </span>
                  <span className="font-syne text-lg sm:text-xl font-extrabold text-[#CCFF00] mt-0.5 block">
                    150+ PARTICIPANTS
                  </span>
                </div>
                <div className="px-6 sm:px-10 py-4 flex items-baseline justify-between sm:block">
                  <span className="font-mono text-[10px] tracking-[0.22em] text-[#999999] uppercase block">
                    DIVISION
                  </span>
                  <span className="font-syne text-lg sm:text-xl font-extrabold text-[#F5F5F5] mt-0.5 block">
                    FINTECH &amp; AI
                  </span>
                </div>
              </div>

              {/* Main Editorial Spread */}
              <div className="relative z-10 p-6 sm:p-10 space-y-8 [transform-style:preserve-3d]">
                <h3 className="font-syne text-3xl sm:text-5xl lg:text-6xl font-extrabold text-[#F5F5F5] tracking-tight leading-[1.02] [transform:translateZ(20px)]">
                  36 Hours. 150+ Participants. <br className="hidden sm:inline" />
                  <span className="font-serif-italic font-normal italic text-[#CCFF00] text-4xl sm:text-6xl lg:text-7xl">
                    A FinTech Award Showcase.
                  </span>
                </h3>

                <div className="max-w-3xl border-l-2 border-[#CCFF00] pl-5 sm:pl-7 space-y-4">
                  <p className="font-sans text-base sm:text-lg text-[#F5F5F5] leading-relaxed">
                    I secured third place in <strong className="font-semibold">Finathon</strong>, a
                    36-hour finance-focused hackathon with over 150 participants.
                  </p>
                  <p className="font-sans text-sm sm:text-base text-[#999999] leading-relaxed">
                    Our challenge focused on building an AI-powered bank transaction intelligence
                    solution for Indian SMEs, exploring automated transaction categorization,
                    financial record matching, and fraud detection.
                  </p>

                  <div className="pt-2 flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider">
                    <span className="text-[#999999] mr-1">DOMAIN:</span>
                    {['FinTech', 'Artificial Intelligence', 'Financial Automation'].map((domain) => (
                      <span
                        key={domain}
                        className="px-3 py-1 bg-[#080808] border border-[#262626] text-[#F5F5F5]"
                      >
                        {domain}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Solution Architecture & Capabilities */}
                <div className="pt-8 border-t border-[#262626] space-y-6">
                  <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                    <div>
                      <span className="font-mono text-[10px] tracking-[0.24em] text-[#CCFF00] uppercase block mb-1.5">
                        CHALLENGE PROTOTYPE // SOLUTION ARCHITECTURE
                      </span>
                      <h4 className="font-syne text-xl sm:text-2xl font-bold text-[#F5F5F5]">
                        AI-Powered Bank Transaction Intelligence for Indian SMEs
                      </h4>
                    </div>

                    <div className="flex flex-wrap gap-2 text-[11px] font-mono">
                      {[
                        'AI-assisted classification',
                        'Financial automation',
                        'Transaction matching',
                        'Fraud detection',
                      ].map((focus) => (
                        <span
                          key={focus}
                          className="px-2.5 py-1 bg-[#080808] border border-[#262626] text-[#999999]"
                        >
                          {focus}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-[#262626] border border-[#262626]">
                    {[
                      'Bank transaction categorization',
                      'Intelligent matching against known financial records',
                      'Transaction review workflows',
                      'Fraud alerts for recently changed beneficiary accounts',
                      'Voice-based financial queries',
                      'Indian payment methods (UPI, NEFT, RTGS, IMPS)',
                    ].map((concept, cIdx) => (
                      <div
                        key={cIdx}
                        className="flex items-start gap-3 p-4 bg-[#080808] text-xs sm:text-sm font-sans text-[#F5F5F5]"
                      >
                        <span className="font-mono text-[10px] text-[#CCFF00] mt-0.5 shrink-0">
                          0{cIdx + 1}
                        </span>
                        <span className="leading-snug text-[#F5F5F5]/90">{concept}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </article>
          </div>

          {/* ============================================================ */}
          {/* ENTRY 2: SMART INDIA HACKATHON (SIH) 2026                    */}
          {/* ============================================================ */}
          <article ref={entrySihRef} className="relative pt-2 pb-10 border-b border-[#262626]">
            <span
              aria-hidden="true"
              className="absolute -left-[28px] sm:-left-[44px] top-4 w-2 h-2 bg-[#CCFF00] ring-4 ring-[#080808]"
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-baseline">
              <div className="lg:col-span-3 flex items-baseline justify-between lg:block">
                <span className="font-syne text-5xl sm:text-6xl font-extrabold text-[#F5F5F5] tracking-tighter leading-none select-none">
                  2026
                </span>
                <span className="block font-mono text-[10px] tracking-[0.22em] text-[#999999] uppercase mt-2">
                  MILESTONE // 02
                </span>
              </div>

              <div className="lg:col-span-9 space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="px-3 py-1 bg-[#111111] border border-[#CCFF00]/50 text-[#CCFF00] font-mono font-semibold text-[10px] tracking-[0.18em] uppercase">
                    Selected in College-Level Internal Round
                  </span>
                </div>

                <h3 className="font-serif-italic font-normal italic text-3xl sm:text-5xl text-[#CCFF00] tracking-tight leading-none">
                  SMART INDIA HACKATHON (SIH) 2026
                </h3>

                <p className="max-w-xl font-sans text-sm sm:text-base text-[#999999] leading-relaxed">
                  Participated in Smart India Hackathon 2026 and was selected in the college-level
                  internal round.
                </p>
              </div>
            </div>
          </article>

          {/* ============================================================ */}
          {/* ENTRY 3: 2025 — ZIGNASA                                      */}
          {/* ============================================================ */}
          <article ref={entry2025Ref} className="relative pt-2 pb-10 border-b border-[#262626]">
            <span
              aria-hidden="true"
              className="absolute -left-[28px] sm:-left-[44px] top-4 w-2 h-2 bg-[#F5F5F5] ring-4 ring-[#080808]"
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-baseline">
              <div className="lg:col-span-3 flex items-baseline justify-between lg:block">
                <span className="font-syne text-5xl sm:text-6xl font-extrabold text-[#F5F5F5] tracking-tighter leading-none select-none">
                  2025
                </span>
                <span className="block font-mono text-[10px] tracking-[0.22em] text-[#999999] uppercase mt-2">
                  MILESTONE // 03
                </span>
              </div>

              <div className="lg:col-span-9 space-y-3">
                <span className="font-mono text-[11px] tracking-[0.22em] text-[#CCFF00] uppercase block">
                  HACKATHON PARTICIPATION
                </span>
                <h3 className="font-serif-italic font-normal italic text-4xl sm:text-5xl text-[#F5F5F5] tracking-tight leading-none">
                  ZIGNASA
                </h3>
                <p className="max-w-xl font-sans text-sm sm:text-base text-[#999999] leading-relaxed pt-1">
                  Selected a problem statement and turned the idea into a working website during the
                  hackathon.
                </p>
              </div>
            </div>
          </article>

          {/* ============================================================ */}
          {/* ENTRY 4: 2026 — IGNITIA                                      */}
          {/* ============================================================ */}
          <article ref={entry2026Ref} className="relative pt-2 pb-4">
            <span
              aria-hidden="true"
              className="absolute -left-[28px] sm:-left-[44px] top-4 w-2 h-2 bg-[#CCFF00] ring-4 ring-[#080808]"
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-baseline">
              <div className="lg:col-span-3 flex items-baseline justify-between lg:block">
                <span className="font-syne text-5xl sm:text-6xl font-extrabold text-[#F5F5F5] tracking-tighter leading-none select-none">
                  2026
                </span>
                <span className="block font-mono text-[10px] tracking-[0.22em] text-[#999999] uppercase mt-2">
                  MILESTONE // 04
                </span>
              </div>

              <div className="lg:col-span-9 space-y-3">
                <span className="font-mono text-[11px] tracking-[0.22em] text-[#CCFF00] uppercase block">
                  HACKATHON PARTICIPATION
                </span>
                <h3 className="font-serif-italic font-normal italic text-4xl sm:text-5xl text-[#CCFF00] tracking-tight leading-none">
                  IGNITIA
                </h3>
                <p className="max-w-xl font-sans text-sm sm:text-base text-[#999999] leading-relaxed pt-1">
                  Joined the challenge to build a website-based solution around a given real-world
                  problem statement.
                </p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
