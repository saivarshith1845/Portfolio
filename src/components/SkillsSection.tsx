import React, { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight } from 'lucide-react';
import { useTilt3D } from '../hooks/useTilt3D';

interface SkillItem {
  id: string;
  name: string;
  category: 'PROGRAMMING' | 'DATA' | 'COMPUTER SCIENCE FUNDAMENTALS';
  focus: string;
}

const SKILLS_LIST: SkillItem[] = [
  {
    id: 'c',
    name: 'C',
    category: 'PROGRAMMING',
    focus: 'Low-level memory control, structured programming, and algorithmic problem solving.',
  },
  {
    id: 'python',
    name: 'Python',
    category: 'PROGRAMMING',
    focus: 'Data workflows, applied AI experimentation, scripting, and rapid backend prototyping.',
  },
  {
    id: 'java',
    name: 'Java',
    category: 'PROGRAMMING',
    focus: 'Object-oriented architecture, modular design, and core software engineering patterns.',
  },
  {
    id: 'sql',
    name: 'SQL',
    category: 'DATA',
    focus: 'Relational schema modeling, structured querying, and analytical data management.',
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    category: 'PROGRAMMING',
    focus: 'Interactive browser interfaces, asynchronous web logic, and modern frontend craft.',
  },
  {
    id: 'dsa',
    name: 'Data Structures',
    category: 'COMPUTER SCIENCE FUNDAMENTALS',
    focus: 'Foundational trees, graphs, sorting, hashing, and complexity-aware computation.',
  },
];

export const SkillsSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const rowsWrapRef = useRef<HTMLDivElement>(null);
  const [activeSkill, setActiveSkill] = useState<string>('C');

  const { ref: profileTiltRef, sheenRef: profileSheenRef } = useTilt3D<HTMLDivElement>({
    maxTiltDeg: 2.5,
    perspective: 1200,
  });

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        sectionRef.current,
        { opacity: 0, y: 24 },
        {
          opacity: 1,
          y: 0,
          duration: 0.75,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 84%',
            toggleActions: 'play none none none',
          },
        }
      );

      if (rowsWrapRef.current) {
        const items = rowsWrapRef.current.querySelectorAll('[data-skill-row]');
        gsap.fromTo(
          items,
          { opacity: 0, x: -16 },
          {
            opacity: 1,
            x: 0,
            duration: 0.55,
            stagger: 0.06,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: rowsWrapRef.current,
              start: 'top 82%',
              toggleActions: 'play none none none',
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const currentSkill = SKILLS_LIST.find((s) => s.name === activeSkill) ?? SKILLS_LIST[0];

  return (
    <section
      id="skills"
      ref={sectionRef}
      className="relative w-full min-h-[85vh] bg-transparent text-[#F5F5F5] py-24 sm:py-32 px-5 sm:px-10 lg:px-12 overflow-hidden flex flex-col justify-center border-t border-[#262626]"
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

        {/* Two-Column Language Matrix & Technical Profile */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* LEFT: Interactive Language Matrix */}
          <div className="lg:col-span-6 flex flex-col space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#262626] text-[10px] font-mono text-[#999999] tracking-[0.22em] uppercase">
              <span>01 // LANGUAGE MATRIX</span>
              <span>DOMAIN</span>
            </div>

            <div
              ref={rowsWrapRef}
              className="divide-y divide-[#262626] border border-[#262626] bg-[#111111]/90 flex-1"
            >
              {SKILLS_LIST.map((skill, idx) => {
                const isActive = activeSkill === skill.name;
                return (
                  <button
                    key={skill.id}
                    type="button"
                    data-skill-row
                    onClick={() => setActiveSkill(skill.name)}
                    data-cursor="hover"
                    className={`w-full text-left group p-4 sm:p-5 transition-all duration-200 cursor-pointer flex items-center justify-between ${
                      isActive
                        ? 'bg-[#CCFF00] text-[#080808]'
                        : 'bg-transparent text-[#F5F5F5] hover:bg-[#161616]'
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
                      <h3 className="font-syne text-lg sm:text-xl font-bold tracking-tight uppercase transition-transform duration-200 group-hover:translate-x-1">
                        {skill.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`font-mono text-[10px] uppercase tracking-wider hidden sm:inline ${
                          isActive ? 'text-[#080808]/80 font-semibold' : 'text-[#999999]'
                        }`}
                      >
                        {skill.category === 'COMPUTER SCIENCE FUNDAMENTALS'
                          ? 'CS FUNDAMENTALS'
                          : skill.category}
                      </span>
                      <ArrowRight
                        className={`w-4 h-4 transition-transform duration-200 ${
                          isActive
                            ? 'text-[#080808] translate-x-0.5'
                            : 'text-[#999999] group-hover:text-[#CCFF00] group-hover:translate-x-1'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT: 2.5D Interactive Technical Profile */}
          <div className="lg:col-span-6 flex flex-col space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#262626] text-[10px] font-mono text-[#999999] tracking-[0.22em] uppercase">
              <span>02 // TECHNICAL PROFILE</span>
              <span className="text-[#CCFF00]">{currentSkill.name}</span>
            </div>

            <div
              ref={profileTiltRef}
              className="relative p-6 sm:p-8 border border-[#262626] bg-[#111111]/90 flex-1 flex flex-col justify-between space-y-8 [transform-style:preserve-3d] will-change-transform"
            >
              <div
                ref={profileSheenRef}
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none opacity-0 z-0"
              />

              <div className="relative z-10 space-y-6 [transform:translateZ(18px)]">
                {/* PROGRAMMING */}
                <div className="space-y-3">
                  <span className="block font-mono text-[10px] tracking-[0.24em] text-[#999999] uppercase">
                    PROGRAMMING
                  </span>
                  <div className="flex flex-wrap gap-2.5">
                    {['C', 'Python', 'Java', 'JavaScript'].map((lang) => {
                      const selected = activeSkill === lang;
                      return (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => setActiveSkill(lang)}
                          data-cursor="hover"
                          className={`px-4 py-2 text-xs font-mono font-semibold uppercase border transition-colors cursor-pointer ${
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
                <div className="space-y-3 pt-5 border-t border-[#262626]">
                  <span className="block font-mono text-[10px] tracking-[0.24em] text-[#999999] uppercase">
                    DATA
                  </span>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveSkill('SQL')}
                      data-cursor="hover"
                      className={`px-4 py-2 text-xs font-mono font-semibold uppercase border transition-colors cursor-pointer ${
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
                <div className="space-y-3 pt-5 border-t border-[#262626]">
                  <span className="block font-mono text-[10px] tracking-[0.24em] text-[#999999] uppercase">
                    COMPUTER SCIENCE FUNDAMENTALS
                  </span>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveSkill('Data Structures')}
                      data-cursor="hover"
                      className={`px-4 py-2 text-xs font-mono font-semibold uppercase border transition-colors cursor-pointer ${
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

              {/* Selected Skill Architectural Focus */}
              <div className="relative z-10 pt-5 border-t border-[#262626] space-y-2 [transform:translateZ(24px)]">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em]">
                  <span className="text-[#999999]">SELECTED FOCUS</span>
                  <span className="text-[#CCFF00] font-semibold">
                    {currentSkill.name} // {currentSkill.category}
                  </span>
                </div>
                <p className="font-sans text-xs sm:text-sm text-[#999999] leading-relaxed">
                  {currentSkill.focus}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
