import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { PROJECTS } from '../data/portfolioData';
import { Project } from '../types';
import { useTilt3D } from '../hooks/useTilt3D';

interface WorkSectionProps {
  onSelectProject?: (project: Project) => void;
}

interface ProjectPlateProps {
  project: Project;
  indexLabel: string;
  alignRight?: boolean;
  serifTitle?: boolean;
  onSelect: (project: Project) => void;
}

const ProjectPlate: React.FC<ProjectPlateProps> = ({
  project,
  indexLabel,
  alignRight = false,
  serifTitle = false,
  onSelect,
}) => {
  const revealRef = useRef<HTMLDivElement>(null);
  const { ref: tiltRef, sheenRef } = useTilt3D<HTMLElement>({
    maxTiltDeg: 3.2,
    perspective: 1300,
  });

  useEffect(() => {
    const el = revealRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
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
    }, revealRef);

    return () => ctx.revert();
  }, []);

  const hasScreenshot = Boolean(project.imageUrl);

  return (
    <div ref={revealRef}>
      <article
        ref={tiltRef}
        onClick={() => onSelect(project)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(project);
          }
        }}
        tabIndex={0}
        role="button"
        aria-label={`Inspect ${project.title} project details`}
        data-cursor="project"
        className="group relative w-full bg-[#080808]/95 border border-[#262626] hover:border-[#CCFF00] transition-colors duration-300 cursor-pointer [transform-style:preserve-3d] will-change-transform focus:outline-none focus-visible:border-[#CCFF00]"
      >
        {/* Subtle 3D Specular Sheen */}
        <div
          ref={sheenRef}
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none opacity-0 z-0"
        />

        {/* Top Bar */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-6 sm:px-8 py-4 border-b border-[#262626]">
          <div className="flex items-center gap-3 font-mono text-xs">
            <span className="font-bold text-xs px-2.5 py-1 bg-[#CCFF00] text-[#080808]">
              {indexLabel}
            </span>
            <span className="text-[11px] tracking-[0.22em] text-[#999999] uppercase">
              FEATURED WORK // {project.badge}
            </span>
          </div>

          <div className="flex items-center gap-4">
            {project.systemStatus && (
              <span className="hidden sm:inline font-mono text-[10px] tracking-[0.2em] text-[#999999] uppercase border border-[#262626] px-2.5 py-1">
                {project.systemStatus}
              </span>
            )}
            <span className="flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] uppercase text-[#F5F5F5] group-hover:text-[#CCFF00] transition-colors">
              <span>VIEW PROJECT</span>
              <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </div>
        </div>

        {/* Main 3D Showcase Body */}
        {hasScreenshot ? (
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 [transform-style:preserve-3d]">
            <div
              className={`lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between space-y-8 [transform:translateZ(26px)] ${
                alignRight ? 'lg:order-2 lg:text-right lg:items-end' : ''
              }`}
            >
              <h3
                className={
                  serifTitle
                    ? 'font-serif-italic font-normal italic text-5xl sm:text-7xl xl:text-8xl text-[#CCFF00] group-hover:text-[#F5F5F5] tracking-[-0.02em] leading-[0.88] uppercase transition-colors duration-300'
                    : 'font-syne text-5xl sm:text-7xl xl:text-8xl font-extrabold text-[#F5F5F5] group-hover:text-[#CCFF00] tracking-[-0.03em] leading-[0.88] uppercase transition-colors duration-300'
                }
              >
                {project.title}
              </h3>

              <p
                className={`font-sans text-base sm:text-lg text-[#999999] leading-relaxed max-w-xl border-[#CCFF00] ${
                  alignRight
                    ? 'border-l-2 lg:border-l-0 lg:border-r-2 pl-5 lg:pl-0 lg:pr-5'
                    : 'border-l-2 pl-5'
                }`}
              >
                {project.description}
              </p>
            </div>

            <div
              className={`lg:col-span-5 border-t lg:border-t-0 border-[#262626] bg-[#0B0B0B] overflow-hidden relative min-h-[240px] sm:min-h-[300px] ${
                alignRight ? 'lg:order-1 lg:border-r' : 'lg:border-l'
              }`}
            >
              <img
                src={project.imageUrl}
                alt={`${project.title} application screenshot`}
                loading="lazy"
                className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-500 ease-out"
              />
            </div>
          </div>
        ) : (
          /* Intentional Editorial 3D Architecture Composition (No empty image slot) */
          <div className="relative z-10 p-6 sm:p-10 lg:p-12 space-y-10 [transform-style:preserve-3d] overflow-hidden">
            {/* Subtle Abstract 2.5D Perspective Grid Accent */}
            <svg
              aria-hidden="true"
              viewBox="0 0 420 180"
              className={`hidden sm:block absolute top-6 ${
                alignRight ? 'left-8' : 'right-8'
              } w-64 lg:w-80 h-auto pointer-events-none opacity-35 group-hover:opacity-65 transition-opacity duration-500 [transform:translateZ(10px)]`}
              fill="none"
            >
              <path d="M 30 150 L 120 30 L 390 30 L 300 150 Z" stroke="#262626" strokeWidth="1" />
              <path
                d="M 75 130 L 145 50 L 345 50 L 275 130 Z"
                stroke="#CCFF00"
                strokeOpacity="0.28"
                strokeWidth="0.9"
              />
              <line x1="120" y1="30" x2="300" y2="150" stroke="#262626" strokeWidth="0.8" />
              <line x1="390" y1="30" x2="30" y2="150" stroke="#262626" strokeWidth="0.8" />
            </svg>

            <div
              className={`relative z-10 flex flex-col ${
                alignRight ? 'lg:items-end lg:text-right' : 'items-start'
              } [transform:translateZ(34px)]`}
            >
              <h3
                className={
                  serifTitle
                    ? 'font-serif-italic font-normal italic text-5xl sm:text-7xl lg:text-8xl xl:text-[6.5rem] text-[#CCFF00] group-hover:text-[#F5F5F5] tracking-[-0.02em] leading-[0.88] uppercase transition-colors duration-300'
                    : 'font-syne text-5xl sm:text-7xl lg:text-8xl xl:text-[6.5rem] font-extrabold text-[#F5F5F5] group-hover:text-[#CCFF00] tracking-[-0.03em] leading-[0.88] uppercase transition-colors duration-300'
                }
              >
                {project.title}
              </h3>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end pt-6 border-t border-[#262626] [transform-style:preserve-3d]">
              {/* Description */}
              <div
                className={`lg:col-span-7 [transform:translateZ(20px)] ${
                  alignRight ? 'lg:order-2' : ''
                }`}
              >
                <p
                  className={`font-sans text-base sm:text-lg text-[#999999] leading-relaxed max-w-2xl border-[#CCFF00] ${
                    alignRight
                      ? 'border-l-2 lg:border-l-0 lg:border-r-2 pl-5 lg:pl-0 lg:pr-5 lg:ml-auto lg:text-right'
                      : 'border-l-2 pl-5'
                  }`}
                >
                  {project.description}
                </p>
              </div>

              {/* Capabilities & Stack */}
              <div
                className={`lg:col-span-5 space-y-4 [transform:translateZ(24px)] ${
                  alignRight ? 'lg:order-1' : ''
                }`}
              >
                {project.metrics && project.metrics.length > 0 && (
                  <ul className="space-y-2 border-l border-[#262626] pl-4">
                    {project.metrics.map((metric, idx) => (
                      <li
                        key={idx}
                        className="flex items-center gap-2.5 text-xs font-mono text-[#F5F5F5]/85"
                      >
                        <span className="w-1.5 h-1.5 bg-[#CCFF00] shrink-0" />
                        <span>{metric}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  {project.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 bg-[#111111] border border-[#262626] group-hover:border-[#CCFF00]/40 text-[10px] font-mono tracking-wider uppercase text-[#F5F5F5] transition-colors"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Metadata Strip */}
        <div className="relative z-10 px-6 sm:px-8 py-4 border-t border-[#262626] flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] sm:text-[11px] tracking-[0.22em] text-[#999999] uppercase">
          <span>{project.tags.slice(0, 3).join('  /  ')}</span>
          <div className="flex items-center gap-5">
            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                data-cursor="hover"
                className="text-[#F5F5F5] hover:text-[#CCFF00] transition-colors inline-flex items-center gap-1"
              >
                <span>GITHUB</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            )}
            <span className="text-[#CCFF00]">CASE STUDY {indexLabel}</span>
          </div>
        </div>
      </article>
    </div>
  );
};

export const WorkSection: React.FC<WorkSectionProps> = ({ onSelectProject }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const bgTextRef = useRef<HTMLDivElement>(null);

  const wordIdeasRef = useRef<HTMLHeadingElement>(null);
  const wordTakeRef = useRef<HTMLHeadingElement>(null);
  const wordFormRef = useRef<HTMLHeadingElement>(null);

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
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const handleSelect = (project: Project) => {
    onSelectProject?.(project);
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
          {studyflowProject && (
            <ProjectPlate
              project={studyflowProject}
              indexLabel="01"
              onSelect={handleSelect}
            />
          )}

          {timePilotProject && (
            <ProjectPlate
              project={timePilotProject}
              indexLabel="02"
              alignRight
              serifTitle
              onSelect={handleSelect}
            />
          )}
        </div>
      </div>
    </section>
  );
};
