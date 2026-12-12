import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Copy, Check } from 'lucide-react';

export const ContactSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const bgTextRef = useRef<HTMLDivElement>(null);

  const line1Ref = useRef<HTMLHeadingElement>(null);
  const line2Ref = useRef<HTMLHeadingElement>(null);
  const line3Ref = useRef<HTMLHeadingElement>(null);
  const contactRowRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);

  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      if (bgTextRef.current) {
        gsap.fromTo(
          bgTextRef.current,
          { y: -45 },
          {
            y: 45,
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

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 78%',
          toggleActions: 'play none none none',
        },
      });

      [line1Ref.current, line2Ref.current, line3Ref.current, contactRowRef.current, footerRef.current].forEach(
        (el, idx) => {
          if (!el) return;
          tl.fromTo(
            el,
            { opacity: 0, y: 28 },
            { opacity: 1, y: 0, duration: 0.75, ease: 'power3.out' },
            idx * 0.1
          );
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const emailAddress = 'tannerusaivarshith55@gmail.com';

  const handleCopyEmail = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard?.writeText(emailAddress);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const links = [
    {
      label: 'EMAIL',
      value: emailAddress,
      href: `mailto:${emailAddress}`,
      external: false,
      copyable: true,
    },
    {
      label: 'GITHUB',
      value: 'github.com/saivarshith1845',
      href: 'https://github.com/saivarshith1845',
      external: true,
      copyable: false,
    },
    {
      label: 'LINKEDIN',
      value: 'linkedin.com/in/sai-varshith-5282413b5',
      href: 'https://www.linkedin.com/in/sai-varshith-5282413b5',
      external: true,
      copyable: false,
    },
  ];

  return (
    <footer
      id="contact"
      ref={sectionRef}
      className="relative w-full min-h-screen bg-[#111111]/60 text-[#F5F5F5] py-20 sm:py-28 px-5 sm:px-10 lg:px-12 overflow-hidden flex flex-col justify-between border-t border-[#262626]"
    >
      {/* Subtle Oversized Background Typography */}
      <div
        ref={bgTextRef}
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 overflow-hidden select-none"
      >
        <span className="font-syne text-[18vw] font-extrabold text-stroke-subtle uppercase tracking-tighter whitespace-nowrap">
          COLLABORATE
        </span>
      </div>

      <div className="relative z-10 w-full max-w-7xl mx-auto flex flex-col justify-between flex-1">
        {/* Top Section Marker */}
        <div className="w-full mb-12 sm:mb-16 pb-4 border-b border-[#262626] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 bg-[#CCFF00]" />
            <span className="font-mono text-[11px] tracking-[0.28em] text-[#CCFF00] uppercase font-semibold">
              06 / CONTACT
            </span>
          </div>
          <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.24em] text-[#999999] uppercase">
            OPEN FOR COLLABORATION
          </span>
        </div>

        {/* Editorial Closing Statement */}
        <div className="relative w-full my-auto py-8 sm:py-14 flex flex-col space-y-1 sm:space-y-3 select-none">
          <h2
            ref={line1Ref}
            className="font-syne text-5xl sm:text-8xl xl:text-9xl font-extrabold text-[#F5F5F5] tracking-[-0.04em] uppercase leading-[0.88] self-start"
          >
            LET&apos;S BUILD
          </h2>

          <h2
            ref={line2Ref}
            className="font-serif-italic font-normal italic text-6xl sm:text-9xl xl:text-[11rem] text-[#CCFF00] leading-[0.82] tracking-[-0.02em] self-center sm:ml-12"
          >
            SOMETHING
          </h2>

          <h2
            ref={line3Ref}
            className="font-syne font-extrabold text-4xl sm:text-7xl xl:text-8xl text-[#F5F5F5] tracking-[-0.03em] uppercase leading-[0.9] self-end"
          >
            WORTH SEEING<span className="text-[#CCFF00]">.</span>
          </h2>
        </div>

        {/* Minimal Hairline Contact Strip (No unnecessary boxes/cards) */}
        <div
          ref={contactRowRef}
          className="w-full my-10 sm:my-14 border-y border-[#262626] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#262626]"
        >
          {links.map((item) => (
            <a
              key={item.label}
              href={item.href}
              target={item.external ? '_blank' : undefined}
              rel={item.external ? 'noopener noreferrer' : undefined}
              data-cursor="hover"
              className="group relative py-6 md:px-6 first:md:pl-0 last:md:pr-0 flex flex-col justify-between space-y-4 transition-colors duration-200"
            >
              <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.24em] text-[#CCFF00] uppercase">
                <span>{item.label}</span>
                <div className="flex items-center gap-2">
                  {item.copyable && (
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      aria-label="Copy email address"
                      className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#262626] hover:border-[#CCFF00] text-[9px] text-[#999999] hover:text-[#CCFF00] transition-colors cursor-pointer"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="w-3 h-3 text-[#CCFF00]" />
                          <span className="text-[#CCFF00]">COPIED</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>COPY</span>
                        </>
                      )}
                    </button>
                  )}
                  <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </div>

              <span className="font-sans text-sm sm:text-base text-[#F5F5F5] group-hover:text-[#CCFF00] transition-colors truncate font-medium">
                {item.value}
              </span>

              <span
                aria-hidden="true"
                className="h-px w-0 group-hover:w-full bg-[#CCFF00] transition-all duration-300"
              />
            </a>
          ))}
        </div>

        {/* Minimal Editorial Footer */}
        <div
          ref={footerRef}
          className="w-full pt-6 flex flex-col sm:flex-row items-center justify-between text-[10px] tracking-[0.24em] text-[#999999] uppercase font-mono gap-3"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="w-1.5 h-1.5 bg-[#CCFF00]" />
            <span className="text-[#F5F5F5] font-semibold">SAI VARSHITH</span>
            <span className="text-[#262626]">|</span>
            <span>B.TECH CSE · DATA SCIENCE</span>
          </div>

          <div className="text-[#999999]">© 2026 ALL RIGHTS RESERVED</div>
        </div>
      </div>
    </footer>
  );
};
