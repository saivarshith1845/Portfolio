import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, ArrowDown } from 'lucide-react';
import { useTilt3D } from '../hooks/useTilt3D';

interface HeroProps {
  isIntroComplete?: boolean;
  onExplore?: () => void;
  onReplayIntro?: () => void;
}

export const Hero: React.FC<HeroProps> = ({
  isIntroComplete = true,
  onExplore,
  onReplayIntro,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const { ref: stage3DRef } = useTilt3D<HTMLDivElement>({ maxTiltDeg: 3.5, perspective: 1400 });

  // Entrance & scroll parallax refs
  const tagRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const saiScrollRef = useRef<HTMLDivElement>(null);
  const saiRevealRef = useRef<HTMLHeadingElement>(null);
  const varshithScrollRef = useRef<HTMLDivElement>(null);
  const varshithRevealRef = useRef<HTMLHeadingElement>(null);
  const metaRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const bottomBarRef = useRef<HTMLDivElement>(null);

  // ScrollTrigger-driven scroll parallax (isolated from 3D stage tilt)
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      if (saiScrollRef.current) {
        gsap.to(saiScrollRef.current, {
          y: 70,
          opacity: 0.25,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
      if (varshithScrollRef.current) {
        gsap.to(varshithScrollRef.current, {
          y: 45,
          opacity: 0.25,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  // GSAP Entrance Sequence
  useEffect(() => {
    if (!isIntroComplete) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      gsap.set([tagRef.current, statusRef.current], { opacity: 0, y: -14 });
      gsap.set([saiRevealRef.current, varshithRevealRef.current], { opacity: 0, y: 36 });
      gsap.set([metaRef.current, ctaRef.current, bottomBarRef.current], { opacity: 0, y: 20 });

      tl.to([tagRef.current, statusRef.current], {
        opacity: 1,
        y: 0,
        duration: 0.55,
        stagger: 0.08,
      }, 0.05)
        .to(saiRevealRef.current, {
          opacity: 1,
          y: 0,
          duration: 0.8,
        }, 0.18)
        .to(varshithRevealRef.current, {
          opacity: 1,
          y: 0,
          duration: 0.85,
        }, 0.3)
        .to(metaRef.current, {
          opacity: 1,
          y: 0,
          duration: 0.65,
        }, 0.45)
        .to(ctaRef.current, {
          opacity: 1,
          y: 0,
          duration: 0.65,
        }, 0.55)
        .to(bottomBarRef.current, {
          opacity: 1,
          y: 0,
          duration: 0.6,
        }, 0.65);
    }, sectionRef);

    return () => ctx.revert();
  }, [isIntroComplete]);

  const handleExplore = () => {
    if (onExplore) {
      onExplore();
    } else {
      document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative w-full min-h-screen bg-transparent text-[#F5F5F5] overflow-hidden flex flex-col justify-between pt-22 pb-8 px-5 sm:px-10 lg:px-12"
    >
      {/* Top Architectural Index Bar */}
      <div className="relative z-20 w-full max-w-7xl mx-auto flex items-center justify-between pt-2 pb-4 border-b border-[#262626]">
        <div ref={tagRef} className="flex items-center gap-3">
          <span className="w-2 h-2 bg-[#CCFF00]" />
          <span className="font-mono text-[11px] sm:text-xs tracking-[0.28em] text-[#CCFF00] uppercase font-semibold">
            01 / PORTFOLIO
          </span>
        </div>

        <div ref={statusRef} className="flex items-center gap-5">
          <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.22em] text-[#999999] uppercase hidden sm:inline">
            HYDERABAD, IN // 2026
          </span>
          {onReplayIntro && (
            <button
              onClick={onReplayIntro}
              data-cursor="hover"
              className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#999999] hover:text-[#CCFF00] border-b border-[#262626] hover:border-[#CCFF00] transition-colors py-0.5 cursor-pointer"
            >
              [ REPLAY INTRO ]
            </button>
          )}
        </div>
      </div>

      {/* Main 3D Perspective Stage */}
      <div
        ref={stage3DRef}
        className="relative z-20 w-full max-w-7xl mx-auto my-auto py-10 sm:py-14 flex flex-col justify-center [transform-style:preserve-3d] will-change-transform"
      >
        {/* Top Display Row: SAI (z: 24px) + Role Descriptor (z: 36px) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 items-end gap-6 lg:gap-8 [transform-style:preserve-3d]">
          <div
            ref={saiScrollRef}
            className="lg:col-span-8 [transform:translateZ(24px)] [transform-style:preserve-3d]"
          >
            <h1
              ref={saiRevealRef}
              data-cursor="accent"
              className="font-syne font-extrabold text-[22vw] sm:text-[16vw] lg:text-[12.5rem] xl:text-[14rem] tracking-[-0.04em] text-[#F5F5F5] leading-[0.8] uppercase select-none"
            >
              SAI
            </h1>
          </div>

          <div
            ref={metaRef}
            className="lg:col-span-4 lg:pb-3 flex flex-col items-start lg:items-end lg:text-right space-y-2 border-l-2 lg:border-l-0 lg:border-r-2 border-[#CCFF00] pl-4 lg:pl-0 lg:pr-4 [transform:translateZ(36px)]"
          >
            <span className="font-mono text-[10px] tracking-[0.26em] text-[#999999] uppercase">
              DISCIPLINE
            </span>
            <h2 className="font-syne font-extrabold text-sm sm:text-base tracking-[0.2em] text-[#F5F5F5] uppercase">
              SOFTWARE DEVELOPER
            </h2>
            <p className="font-mono text-[11px] sm:text-xs tracking-[0.22em] text-[#999999] uppercase">
              CSE <span className="text-[#CCFF00]">•</span> DATA SCIENCE <span className="text-[#CCFF00]">•</span> WEB
            </p>
          </div>
        </div>

        {/* Second Sweeping Display Row: VARSHITH (closest 3D plane z: 54px) */}
        <div
          ref={varshithScrollRef}
          className="mt-1 sm:-mt-2 lg:pl-[8%] [transform:translateZ(54px)] [transform-style:preserve-3d]"
        >
          <h1
            ref={varshithRevealRef}
            data-cursor="accent"
            className="font-serif-italic font-normal italic text-[17.5vw] sm:text-[14.5vw] lg:text-[11.5rem] xl:text-[13rem] tracking-[-0.02em] text-[#CCFF00] leading-[0.86] uppercase select-none"
          >
            VARSHITH
          </h1>
        </div>

        {/* Bottom Interactive Action Strip */}
        <div
          ref={ctaRef}
          className="mt-10 sm:mt-14 pt-8 border-t border-[#262626] flex flex-col sm:flex-row sm:items-center justify-between gap-6 [transform:translateZ(18px)]"
        >
          <p className="font-sans text-sm sm:text-base text-[#999999] max-w-md leading-relaxed">
            Crafting interactive web applications, AI-powered workflows, and clean software systems.
          </p>

          <button
            onClick={handleExplore}
            data-cursor="hover"
            className="group inline-flex items-center justify-between sm:justify-center gap-4 px-7 py-4 bg-[#CCFF00] text-[#080808] hover:bg-[#F5F5F5] font-syne text-xs sm:text-sm font-extrabold tracking-[0.22em] uppercase transition-colors duration-200 cursor-pointer shrink-0"
          >
            <span>ENTER EXPERIENCE</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
          </button>
        </div>
      </div>

      {/* Bottom Strip */}
      <div
        ref={bottomBarRef}
        className="relative z-20 w-full max-w-7xl mx-auto flex items-center justify-between pt-4 border-t border-[#262626] font-mono text-[10px] sm:text-[11px] tracking-[0.24em] text-[#999999] uppercase"
      >
        <div className="flex items-center gap-2.5">
          <span className="w-1.5 h-1.5 bg-[#CCFF00]" />
          <span className="text-[#F5F5F5]">PORTFOLIO // 2026</span>
        </div>

        <button
          onClick={handleExplore}
          data-cursor="hover"
          className="group flex items-center gap-2 text-[#F5F5F5] hover:text-[#CCFF00] transition-colors cursor-pointer font-mono"
        >
          <ArrowDown className="w-3.5 h-3.5 text-[#CCFF00] transition-transform duration-200 group-hover:translate-y-0.5" />
          <span className="tracking-[0.26em]">EXPLORE</span>
        </button>
      </div>
    </section>
  );
};
