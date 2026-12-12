import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useTilt3D } from '../hooks/useTilt3D';

export const IdentitySection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const leftColRef = useRef<HTMLDivElement>(null);
  const portraitImgRef = useRef<HTMLImageElement>(null);
  const rightColRef = useRef<HTMLDivElement>(null);
  const educationRef = useRef<HTMLDivElement>(null);

  const { ref: portraitTiltRef, sheenRef: portraitSheenRef } = useTilt3D<HTMLDivElement>({
    maxTiltDeg: 5,
    perspective: 1100,
    scale: 1.01,
  });

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 78%',
          toggleActions: 'play none none none',
        },
      });

      if (leftColRef.current) {
        tl.fromTo(
          leftColRef.current,
          { opacity: 0, y: 36, clipPath: 'inset(8% 0% 0% 0%)' },
          {
            opacity: 1,
            y: 0,
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 0.95,
            ease: 'power3.out',
          },
          0.05
        );
      }

      if (portraitImgRef.current) {
        tl.fromTo(
          portraitImgRef.current,
          { scale: 1.09 },
          { scale: 1, duration: 1.15, ease: 'power3.out' },
          0.05
        );
      }

      if (rightColRef.current) {
        tl.fromTo(
          rightColRef.current,
          { opacity: 0, y: 32 },
          { opacity: 1, y: 0, duration: 0.85, ease: 'power3.out' },
          0.18
        );
      }

      if (educationRef.current) {
        tl.fromTo(
          educationRef.current,
          { opacity: 0, y: 24 },
          { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' },
          0.32
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative w-full min-h-screen bg-[#111111]/60 text-[#F5F5F5] py-24 sm:py-32 px-5 sm:px-10 lg:px-12 overflow-hidden flex flex-col justify-center border-t border-[#262626]"
    >
      <div className="relative z-10 w-full max-w-7xl mx-auto">
        {/* Top Section Marker */}
        <div className="w-full mb-12 sm:mb-16 pb-4 border-b border-[#262626] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 bg-[#CCFF00]" />
            <span className="font-mono text-[11px] tracking-[0.28em] text-[#CCFF00] uppercase font-semibold">
              02 / ABOUT
            </span>
          </div>
          <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.24em] text-[#999999] uppercase">
            EDITORIAL PROFILE
          </span>
        </div>

        {/* Asymmetrical Magazine Spread */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* LEFT: 2.5D Editorial Portrait (5 Columns) */}
          <div ref={leftColRef} className="lg:col-span-5 flex justify-center lg:justify-start">
            <div
              ref={portraitTiltRef}
              className="relative w-full max-w-[360px] sm:max-w-[420px] lg:max-w-none [transform-style:preserve-3d] will-change-transform"
            >
              {/* Back-plane Offset Frame (z: -24px) */}
              <div className="hidden sm:block absolute inset-0 translate-x-3 translate-y-3 border border-[#CCFF00]/45 pointer-events-none [transform:translateZ(-24px)]" />

              <div
                id="portrait-card"
                data-cursor="portrait"
                className="relative aspect-[4/5] w-full overflow-hidden border border-[#262626] hover:border-[#CCFF00] bg-[#080808] group transition-colors duration-300 [transform-style:preserve-3d]"
              >
                <img
                  ref={portraitImgRef}
                  src="/images/sai-varshith.jpg"
                  alt="Sai Varshith Editorial Portrait"
                  loading="eager"
                  className="w-full h-full object-cover object-top will-change-transform"
                />

                {/* Subtle 3D Specular Sheen */}
                <div
                  ref={portraitSheenRef}
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none opacity-0"
                />

                {/* Foreground Caption Strip (z: 24px) */}
                <div className="absolute inset-x-0 bottom-0 bg-[#080808]/92 border-t border-[#262626] px-4 py-3 flex items-center justify-between [transform:translateZ(24px)]">
                  <span className="font-syne text-[10px] tracking-[0.22em] text-[#F5F5F5] uppercase font-bold">
                    SAI VARSHITH
                  </span>
                  <span className="font-mono text-[10px] tracking-[0.2em] text-[#CCFF00] uppercase">
                    HYDERABAD, IN
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Editorial Bio & Integrated Education (7 Columns) */}
          <div className="lg:col-span-7 flex flex-col space-y-12 lg:pl-4">
            {/* ABOUT ME */}
            <div ref={rightColRef} className="space-y-6">
              <div className="flex items-center gap-3">
                <span className="w-1.5 h-1.5 bg-[#CCFF00]" />
                <h2 className="font-mono text-xs tracking-[0.28em] text-[#999999] uppercase">
                  ABOUT ME
                </h2>
              </div>

              <h3 className="font-syne text-3xl sm:text-5xl lg:text-6xl font-extrabold text-[#F5F5F5] tracking-tight leading-[0.98] uppercase">
                PERSPECTIVE &amp; <br className="hidden sm:block" />
                <span className="font-serif-italic font-normal italic text-[#CCFF00] lowercase text-4xl sm:text-6xl lg:text-7xl">
                  creative focus
                </span>
              </h3>

              <div className="space-y-4 max-w-xl font-sans text-base sm:text-lg leading-relaxed border-l-2 border-[#CCFF00] pl-5 sm:pl-6 py-1">
                <p className="text-[#F5F5F5]">
                  I am <strong className="font-semibold text-[#F5F5F5]">Sai Varshith</strong>, a
                  2nd-year B.Tech Computer Science and Engineering student specializing in Data
                  Science at MLR Institute of Technology.
                </p>
                <p className="text-sm sm:text-base text-[#999999]">
                  I am interested in building web applications and creating interactive digital
                  experiences, combining clean design with thoughtful visual details.
                </p>
              </div>
            </div>

            {/* EDUCATION (Integrated editorial typography — no boxed card) */}
            <div ref={educationRef} className="space-y-5 pt-8 border-t border-[#262626]">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="w-1.5 h-1.5 bg-[#CCFF00]" />
                  <h2 className="font-mono text-xs tracking-[0.28em] text-[#999999] uppercase">
                    EDUCATION
                  </h2>
                </div>
                <span className="font-mono text-[10px] tracking-[0.2em] text-[#CCFF00] uppercase">
                  ONGOING // 2ND YEAR
                </span>
              </div>

              <div className="border-l-2 border-[#262626] hover:border-[#CCFF00] transition-colors duration-200 pl-5 sm:pl-6 py-1 space-y-2 max-w-2xl">
                <h4 className="font-syne text-xl sm:text-2xl font-bold text-[#F5F5F5]">
                  MLR Institute of Technology (MLRIT)
                </h4>
                <p className="font-sans text-sm sm:text-base text-[#999999]">
                  B.Tech — Computer Science &amp; Engineering
                </p>
                <p className="font-mono text-[11px] tracking-[0.18em] text-[#CCFF00] uppercase pt-1">
                  SPECIALIZATION: DATA SCIENCE
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
