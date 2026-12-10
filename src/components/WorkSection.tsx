import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { PROJECTS } from '../data/portfolioData';
import { Project } from '../types';

interface WorkSectionProps {
  onSelectProject?: (project: Project) => void;
}

export const WorkSection: React.FC<WorkSectionProps> = ({ onSelectProject }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const bgTextRef = useRef<HTMLDivElement>(null);

  const wordIdeasRef = useRef<HTMLHeadingElement>(null);
  const wordTakeRef = useRef<HTMLHeadingElement>(null);
  const wordFormRef = useRef<HTMLHeadingElement>(null);

  const studyflowRef = useRef<HTMLDivElement>(null);
  const timepilotRef = useRef<HTMLDivElement>(null);
  const studyflowImgRef = useRef<HTMLImageElement>(null);
  const timepilotImgRef = useRef<HTMLImageElement>(null);

  const studyflowProject = PROJECTS.find((p) => p.id === 'studyflow');
  const timePilotProject = PROJECTS.find((p) => p.id === 'time-pilot');

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      if (bgTextRef.current) {
        gsap.fromTo(
          bgTextRef.current,
          { y: -60 },
          {
            y: 60,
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

      if (wordIdeasRef.current) {
        gsap.fromTo(
          wordIdeasRef.current,
          { x: -12 },
          {
            x: 16,
            ease: 'none',
            scrollTrigger: {
              trigger: wordIdeasRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1,
            },
          }
        );
      }

      if (wordTakeRef.current) {
        gsap.fromTo(
          wordTakeRef.current,
          { x: 20 },
          {
            x: -20,
            ease: 'none',
            scrollTrigger: {
              trigger: wordTakeRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1,
            },
          }
        );
      }

      if (wordFormRef.current) {
        gsap.fromTo(
          wordFormRef.current,
          { x: -10 },
          {
            x: 14,
            ease: 'none',
            scrollTrigger: {
              trigger: wordFormRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1,
            },
          }
        );
      }

      [studyflowRef.current, timepilotRef.current].forEach((el) => {
        if (!el) return;
        gsap.fromTo(
          el,
          { opacity: 0, y: 36 },
          {
            opacity: 1,
            y: 0,
            duration: 0.85,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 84%',
              toggleActions: 'play none none none',
            },
          }
        );
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const openProject = (project?: Project) => {
    if (project && onSelectProject) {
      onSelectProject(project);
    }
  };

  // Subtle GPU image parallax inside preview frame (desktop only)
  const handlePreviewMove = (
    e: React.MouseEvent<HTMLDivElement>,
    imgRef: React.RefObject<HTMLImageElement | null>
  ) => {
    if (!imgRef.current) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / rect.width - 0.5;
    const normY = (e.clientY - rect.top) / rect.height - 0.5;

    gsap.to(imgRef.current, {
      x: normX * -12,
      y: normY * -12,
      scale: 1.05,
      duration: 0.45,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  const handlePreviewLeave = (imgRef: React.RefObject<HTMLImageElement | null>) => {
    if (!imgRef.current) return;
    gsap.to(imgRef.current, {
      x: 0,
      y: 0,
      scale: 1,
      duration: 0.55,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  return (
    <section
      id="projects"
      ref={sectionRef}
      className="relative w-full min-h-screen bg-[#111111]/60 text-[#F5F5F5] py-24 sm:py-32 px-5 sm:px-10 lg:px-12 overflow-hidden border-t border-[#262626]"
    >
      {/* Subtle Oversized Editorial Watermark */}
      <div
        ref={bgTextRef}
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 overflow-hidden select-none"
      >
        <span className="font-syne text-[20vw] font-extrabold text-stroke-subtle uppercase tracking-tighter whitespace-nowrap">
          CREATIONS
        </span>
      </div>

      <div className="relative z-10 w-full max-w-7xl mx-auto">
        {/* Top Section Marker */}
        <div className="w-full mb-12 sm:mb-20 pb-4 border-b border-[#262626] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 bg-[#CCFF00]" />
            <span className="font-mono text-[11px] tracking-[0.28em] text-[#CCFF00] uppercase font-semibold">
              04 / SELECTED WORK
            </span>
          </div>
          <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.24em] text-[#999999] uppercase">
            FEATURED PROJECTS // 01 – 02
          </span>
        </div>

        {/* Oversized Editorial Statement */}
        <div className="relative w-full my-10 sm:my-16 flex flex-col space-y-1 sm:space-y-3 select-none">
          <h2
            ref={wordIdeasRef}
            className="font-syne text-6xl sm:text-8xl xl:text-[10.5rem] font-extrabold tracking-[-0.04em] text-[#F5F5F5] uppercase leading-[0.86] self-start"
          >
            IDEAS
          </h2>

          <h2
            ref={wordTakeRef}
            className="font-serif-italic font-normal italic text-7xl sm:text-[10rem] xl:text-[12.5rem] text-[#CCFF00] leading-[0.82] tracking-[-0.02em] self-end md:mr-12 lg:mr-20"
          >
            TAKE
          </h2>

          <h2
            ref={wordFormRef}
            className="font-syne font-extrabold text-5xl sm:text-8xl xl:text-[9.5rem] tracking-[-0.03em] text-[#F5F5F5] uppercase leading-[0.88] self-center sm:ml-16 lg:ml-32"
          >
            FORM<span className="text-[#CCFF00]">.</span>
          </h2>
        </div>

        {/* Index Divider */}
        <div className="w-full my-14 sm:my-20 border-t border-[#262626] pt-4 flex items-center justify-between text-[10px] font-mono tracking-[0.22em] text-[#999999] uppercase">
          <span>CASE STUDIES INDEX</span>
          <span className="text-[#CCFF00]">SELECT PROJECT TO INSPECT</span>
        </div>

        {/* PROJECT SHOWCASES */}
        <div className="space-y-12 sm:space-y-16">
          {/* ============================================================ */}
          {/* PROJECT 01 — STUDYFLOW                                       */}
          {/* ============================================================ */}
          <article
            ref={studyflowRef}
            onClick={() => openProject(studyflowProject)}
            onMouseMove={(e) => handlePreviewMove(e, studyflowImgRef)}
            onMouseLeave={() => handlePreviewLeave(studyflowImgRef)}
            data-cursor="project"
            className="group relative w-full bg-[#080808]/95 border border-[#262626] hover:border-[#CCFF00] transition-colors duration-300 cursor-pointer"
          >
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 px-6 sm:px-8 py-4 border-b border-[#262626]">
              <div className="flex items-center gap-3 font-mono text-xs">
                <span className="font-bold text-xs px-2.5 py-1 bg-[#CCFF00] text-[#080808]">
                  01
                </span>
                <span className="text-[11px] tracking-[0.22em] text-[#999999] uppercase">
                  FEATURED WORK // AI &amp; PRODUCTIVITY
                </span>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openProject(studyflowProject);
                }}
                className="flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] uppercase text-[#F5F5F5] group-hover:text-[#CCFF00] transition-colors cursor-pointer"
              >
                <span>VIEW PROJECT</span>
                <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            </div>

            {/* Asymmetric Content Spread */}
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between space-y-8">
                <h3 className="font-syne text-5xl sm:text-7xl xl:text-8xl font-extrabold text-[#F5F5F5] group-hover:text-[#CCFF00] tracking-[-0.03em] leading-[0.88] uppercase transition-colors duration-300">
                  STUDYFLOW
                </h3>

                <p className="font-sans text-base sm:text-lg text-[#999999] leading-relaxed max-w-xl border-l-2 border-[#CCFF00] pl-5">
                  StudyFlow is an AI-powered student productivity platform that transforms exam
                  preparation into a personalized daily workflow with intelligent planning, progress
                  analytics, quizzes, study notes, and an AI learning assistant.
                </p>
              </div>

              {/* Mockup Preview Frame */}
              <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-[#262626] bg-[#0B0B0B] overflow-hidden relative min-h-[240px] sm:min-h-[300px]">
                <img
                  ref={studyflowImgRef}
                  src="/studyflow_mockup.jpg"
                  alt="StudyFlow interface preview"
                  loading="lazy"
                  className="w-full h-full object-cover object-center opacity-85 group-hover:opacity-100 transition-opacity duration-500 will-change-transform"
                />
              </div>
            </div>

            {/* Bottom Metadata Strip */}
            <div className="px-6 sm:px-8 py-4 border-t border-[#262626] flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] sm:text-[11px] tracking-[0.22em] text-[#999999] uppercase">
              <span>AI &nbsp;/&nbsp; STUDENT PRODUCTIVITY &nbsp;/&nbsp; WEB APPLICATION</span>
              <span className="text-[#CCFF00]">CASE STUDY 01</span>
            </div>
          </article>

          {/* ============================================================ */}
          {/* PROJECT 02 — TIME PILOT AID                                  */}
          {/* ============================================================ */}
          <article
            ref={timepilotRef}
            onClick={() => openProject(timePilotProject)}
            onMouseMove={(e) => handlePreviewMove(e, timepilotImgRef)}
            onMouseLeave={() => handlePreviewLeave(timepilotImgRef)}
            data-cursor="project"
            className="group relative w-full bg-[#080808]/95 border border-[#262626] hover:border-[#CCFF00] transition-colors duration-300 cursor-pointer"
          >
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 px-6 sm:px-8 py-4 border-b border-[#262626]">
              <div className="flex items-center gap-3 font-mono text-xs">
                <span className="font-bold text-xs px-2.5 py-1 bg-[#CCFF00] text-[#080808]">
                  02
                </span>
                <span className="text-[11px] tracking-[0.22em] text-[#999999] uppercase">
                  FEATURED WORK // EMERGENCY SYSTEM
                </span>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openProject(timePilotProject);
                }}
                className="flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] uppercase text-[#F5F5F5] group-hover:text-[#CCFF00] transition-colors cursor-pointer"
              >
                <span>VIEW PROJECT</span>
                <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            </div>

            {/* Reversed Asymmetric Spread */}
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Mockup Preview Frame (Left on Desktop) */}
              <div className="lg:col-span-5 order-2 lg:order-1 border-t lg:border-t-0 lg:border-r border-[#262626] bg-[#0B0B0B] overflow-hidden relative min-h-[240px] sm:min-h-[300px]">
                <img
                  ref={timepilotImgRef}
                  src="/timepilot_mockup.jpg"
                  alt="Time Pilot Aid interface preview"
                  loading="lazy"
                  className="w-full h-full object-cover object-center opacity-85 group-hover:opacity-100 transition-opacity duration-500 will-change-transform"
                />
              </div>

              <div className="lg:col-span-7 order-1 lg:order-2 p-6 sm:p-10 flex flex-col justify-between space-y-8 lg:text-right lg:items-end">
                <h3 className="font-serif-italic font-normal italic text-5xl sm:text-7xl xl:text-8xl text-[#CCFF00] group-hover:text-[#F5F5F5] tracking-[-0.02em] leading-[0.88] uppercase transition-colors duration-300">
                  TIME PILOT AID
                </h3>

                <p className="font-sans text-base sm:text-lg text-[#999999] leading-relaxed max-w-xl border-l-2 lg:border-l-0 lg:border-r-2 border-[#CCFF00] pl-5 lg:pl-0 lg:pr-5">
                  Emergency assistance platform focused on immediate guidance and nearby blood donor
                  discovery.
                </p>
              </div>
            </div>

            {/* Bottom Metadata Strip */}
            <div className="px-6 sm:px-8 py-4 border-t border-[#262626] flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] sm:text-[11px] tracking-[0.22em] text-[#999999] uppercase">
              <span>EMERGENCY ASSISTANCE &nbsp;/&nbsp; WEB APPLICATION &nbsp;/&nbsp; BLOOD DONOR DISCOVERY</span>
              <span className="text-[#CCFF00]">CASE STUDY 02</span>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
