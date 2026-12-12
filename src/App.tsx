import React, { useState, useEffect, useRef, useCallback } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Header, NavSection } from './components/Header';
import { ProfileModal } from './components/ProfileModal';
import { ProjectModal } from './components/ProjectModal';
import { CinematicIntro } from './components/CinematicIntro';
import { AmbientCanvas } from './components/AmbientCanvas';
import { Hero } from './components/Hero';
import { IdentitySection } from './components/IdentitySection';
import { SkillsSection } from './components/SkillsSection';
import { WorkSection } from './components/WorkSection';
import { JourneySection } from './components/JourneySection';
import { ContactSection } from './components/ContactSection';
import { CustomCursor } from './components/CustomCursor';
import { Project } from './types';

export default function App() {
  const [introCompleted, setIntroCompleted] = useState<boolean>(false);
  const [profileOpen, setProfileOpen] = useState<boolean>(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });

    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);

    const updateTicker = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(updateTicker);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(updateTicker);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Pause Lenis background scroll while intro or modal overlays are active
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;

    if (!introCompleted || profileOpen || selectedProject !== null) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [introCompleted, profileOpen, selectedProject]);

  const scrollToSection = useCallback((sectionId: NavSection) => {
    const targetEl = document.getElementById(sectionId);
    if (!targetEl) return;

    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetEl, {
        offset: 0,
        duration: 1.1,
      });
    } else {
      targetEl.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F5F5] font-sans relative overflow-x-hidden selection:bg-[#CCFF00] selection:text-[#080808]">
      {/* Continuous Ambient Motion Background */}
      <AmbientCanvas />

      {/* Subtle architectural drafting grid & micro-grain */}
      <div className="fixed inset-0 bg-architectural-grid pointer-events-none z-0 opacity-70" aria-hidden="true" />
      <div className="fixed inset-0 grain-overlay pointer-events-none z-0 opacity-50" aria-hidden="true" />

      {/* Persistent Editorial Navigation */}
      <Header
        onNavigate={scrollToSection}
        onOpenProfile={() => setProfileOpen(true)}
      />

      {/* Precision Custom Cursor */}
      <CustomCursor />

      {/* Profile Modal */}
      <ProfileModal
        isOpen={profileOpen}
        onClose={() => setProfileOpen(false)}
        onContactClick={() => scrollToSection('contact')}
      />

      {/* Project Detail Modal */}
      <ProjectModal
        project={selectedProject}
        onSelectProject={setSelectedProject}
        onClose={() => setSelectedProject(null)}
      />

      {/* Editorial Initialization Sequence */}
      {!introCompleted && (
        <CinematicIntro onComplete={() => setIntroCompleted(true)} />
      )}

      {/* Main Six-Section Editorial Flow */}
      <main className="relative z-10 w-full">
        <Hero
          isIntroComplete={introCompleted}
          onExplore={() => scrollToSection('about')}
          onViewWork={() => scrollToSection('projects')}
          onReplayIntro={() => setIntroCompleted(false)}
        />
        <IdentitySection />
        <SkillsSection />
        <WorkSection onSelectProject={setSelectedProject} />
        <JourneySection />
        <ContactSection />
      </main>
    </div>
  );
}
