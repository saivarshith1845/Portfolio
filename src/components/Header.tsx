import React, { useState, useEffect, useRef } from 'react';
import { User, X, ArrowUpRight } from 'lucide-react';

export type NavSection = 'home' | 'about' | 'skills' | 'projects' | 'journey' | 'contact';

interface HeaderProps {
  activeSection?: NavSection;
  onNavigate?: (section: NavSection) => void;
  onOpenProfile?: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string; index: string }[] = [
  { id: 'home', label: 'HOME', index: '01' },
  { id: 'about', label: 'ABOUT', index: '02' },
  { id: 'skills', label: 'SKILLS', index: '03' },
  { id: 'projects', label: 'PROJECTS', index: '04' },
  { id: 'journey', label: 'HACKATHONS', index: '05' },
  { id: 'contact', label: 'CONTACT', index: '06' },
];

export const Header: React.FC<HeaderProps> = ({
  activeSection = 'home',
  onNavigate,
  onOpenProfile,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentSection, setCurrentSection] = useState<NavSection>(activeSection);
  const progressBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      // GPU-composited scroll progress rail without React re-renders
      if (progressBarRef.current) {
        const maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight
        );
        const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
        progressBarRef.current.style.transform = `scaleX(${progress})`;
      }

      const triggerLine = window.innerHeight * 0.35;
      for (let i = NAV_ITEMS.length - 1; i >= 0; i--) {
        const el = document.getElementById(NAV_ITEMS[i].id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= triggerLine) {
            setCurrentSection((prev) => (prev === NAV_ITEMS[i].id ? prev : NAV_ITEMS[i].id));
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavClick = (section: NavSection) => {
    setCurrentSection(section);
    setMobileMenuOpen(false);

    if (onNavigate) {
      onNavigate(section);
    } else {
      const targetEl = document.getElementById(section);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const activeIndex = NAV_ITEMS.find((item) => item.id === currentSection)?.index ?? '01';

  return (
    <>
      <header className="fixed top-0 left-0 w-full z-40 bg-[#080808]/90 backdrop-blur-md border-b border-[#262626] transition-colors duration-300">
        <div className="h-16 max-w-7xl mx-auto px-5 sm:px-10 lg:px-12 flex items-center justify-between">
          {/* LEFT: SV Monogram */}
          <button
            onClick={() => handleNavClick('home')}
            data-cursor="hover"
            className="group flex items-center gap-3 cursor-pointer focus:outline-none"
            title="Sai Varshith Portfolio"
          >
            <div className="w-8 h-8 bg-[#111111] border border-[#262626] group-hover:bg-[#CCFF00] group-hover:border-[#CCFF00] flex items-center justify-center transition-colors duration-200">
              <span className="font-syne text-xs font-extrabold text-[#F5F5F5] group-hover:text-[#080808] tracking-tighter">
                SV
              </span>
            </div>
            <span className="w-4 h-px bg-[#262626] group-hover:w-7 group-hover:bg-[#CCFF00] transition-all duration-300" />
            <span className="font-syne text-[11px] tracking-[0.22em] text-[#F5F5F5] uppercase font-bold hidden sm:inline">
              SAI VARSHITH
            </span>
          </button>

          {/* DESKTOP NAV */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = currentSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  data-cursor="hover"
                  aria-current={isActive ? 'page' : undefined}
                  className={`group relative text-[10px] tracking-[0.22em] font-syne font-bold uppercase py-1.5 transition-colors cursor-pointer ${
                    isActive ? 'text-[#CCFF00]' : 'text-[#999999] hover:text-[#F5F5F5]'
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute bottom-0 left-0 h-[1.5px] bg-[#CCFF00] transition-all duration-300 ${
                      isActive ? 'w-full' : 'w-0 group-hover:w-full'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* DESKTOP RIGHT: Section Counter & Profile Trigger */}
          <div className="hidden md:flex items-center gap-5">
            <span className="text-[10px] tracking-[0.2em] font-mono text-[#999999] uppercase hidden lg:inline tabular-nums">
              <span className="text-[#CCFF00]">{activeIndex}</span> / 06
            </span>
            {onOpenProfile && (
              <button
                onClick={onOpenProfile}
                title="Open profile card"
                aria-label="Open profile card"
                data-cursor="hover"
                className="w-8 h-8 bg-[#111111] border border-[#262626] hover:bg-[#CCFF00] hover:border-[#CCFF00] text-[#F5F5F5] hover:text-[#080808] flex items-center justify-center transition-colors duration-200 cursor-pointer"
              >
                <User className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* MOBILE CONTROLS */}
          <div className="flex md:hidden items-center gap-2.5">
            {onOpenProfile && (
              <button
                onClick={onOpenProfile}
                aria-label="Open profile card"
                className="w-8 h-8 bg-[#111111] border border-[#262626] text-[#F5F5F5] hover:border-[#CCFF00] flex items-center justify-center cursor-pointer"
              >
                <User className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="font-mono text-[10px] tracking-[0.22em] uppercase font-bold text-[#F5F5F5] hover:text-[#080808] hover:bg-[#CCFF00] hover:border-[#CCFF00] h-8 px-3 border border-[#262626] bg-[#111111] transition-colors cursor-pointer"
              aria-label="Open navigation menu"
            >
              MENU
            </button>
          </div>
        </div>

        {/* Razor-thin GPU Scroll Progress Hairline */}
        <div className="absolute bottom-0 left-0 right-0 h-[1.5px] pointer-events-none overflow-hidden">
          <div
            ref={progressBarRef}
            className="w-full h-full bg-[#CCFF00] origin-left will-change-transform"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>
      </header>

      {/* FULL-SCREEN MOBILE NAVIGATION OVERLAY */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-0 z-50 bg-[#080808] text-[#F5F5F5] flex flex-col justify-between p-6 sm:p-10 animate-panel-in"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between border-b border-[#262626] pb-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-[#CCFF00] flex items-center justify-center">
                <span className="font-syne text-xs font-extrabold text-[#080808]">SV</span>
              </div>
              <span className="font-mono text-[11px] tracking-[0.25em] text-[#999999] uppercase">
                NAVIGATION
              </span>
            </div>

            <button
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="flex items-center gap-2 font-mono text-xs tracking-widest text-[#F5F5F5] hover:text-[#CCFF00] uppercase p-2 cursor-pointer"
            >
              <span>CLOSE</span>
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Mobile Links */}
          <nav className="flex flex-col my-auto py-6 divide-y divide-[#262626] border-y border-[#262626]">
            {NAV_ITEMS.map((item) => {
              const isActive = currentSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className="group text-left flex items-center justify-between py-4 cursor-pointer"
                >
                  <div className="flex items-baseline gap-4">
                    <span className="font-mono text-xs text-[#CCFF00] font-semibold">
                      {item.index}
                    </span>
                    <span
                      className={`font-syne text-2xl sm:text-3xl font-extrabold tracking-tight uppercase transition-transform duration-200 ${
                        isActive
                          ? 'text-[#CCFF00] translate-x-2'
                          : 'text-[#F5F5F5] group-hover:text-[#CCFF00] group-hover:translate-x-1'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                  <ArrowUpRight
                    className={`w-5 h-5 transition-colors ${
                      isActive ? 'text-[#CCFF00]' : 'text-[#999999] group-hover:text-[#CCFF00]'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Footer note */}
          <div className="pt-4 flex items-center justify-between font-mono text-[10px] tracking-[0.2em] text-[#999999] uppercase">
            <span>SAI VARSHITH · 2026</span>
            <span className="text-[#CCFF00]">BUILD // LEARN // GROW</span>
          </div>
        </div>
      )}
    </>
  );
};
