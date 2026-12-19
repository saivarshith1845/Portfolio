import gsap from 'gsap';
import { Component, Suspense, lazy, useCallback, useEffect, useState, type ReactNode } from 'react';
import { sections, type SectionId } from './content';
import { goToSection, startScroll } from './scroll';
import { setUi, story, useUi } from './story';
import { GlanceSheet, ProjectSheet } from './ui/Dialogs';
import { Header } from './ui/Header';
import { KiteTail } from './ui/KiteTail';
import { About, Achievements, Contact, Education, Home, Projects, Skills } from './ui/Sections';
import { ThreadNav } from './ui/Thread';

const World = lazy(() => import('./scene/World'));

/** The moving version needs WebGL 2, and a visitor who hasn't asked for less motion or data. */
function canMove() {
  if (new URLSearchParams(location.search).has('still')) return false;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return false;
  try {
    return !!document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  } catch {
    return false;
  }
}

/** If the scene fails for any reason, the illustrated page is still a whole page. */
class Guard extends Component<{ onError: () => void; children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function playIntro() {
  story.intro = 0;
  gsap.killTweensOf(story, 'intro');
  gsap.to(story, { intro: 1, duration: 3.4, ease: 'power1.out' });
}

export default function App() {
  const [moving, setMoving] = useState(canMove);
  const [glance, setGlance] = useState(false);
  const ready = useUi((u) => u.ready);

  useEffect(() => {
    document.documentElement.classList.toggle('moving', moving);
    document.documentElement.classList.toggle('still', !moving);
    if (!moving) {
      document.documentElement.classList.remove('night');
      return;
    }
    const stop = startScroll();
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      story.pointer.x = (e.clientX / innerWidth) * 2 - 1;
      story.pointer.y = 1 - (e.clientY / innerHeight) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    const id = location.hash.slice(1) as SectionId;
    if (sections.some((s) => s.id === id)) requestAnimationFrame(() => goToSection(id));
    return () => {
      stop();
      window.removeEventListener('pointermove', onMove);
    };
  }, [moving]);

  const onReady = useCallback(() => {
    setUi({ ready: true });
    playIntro();
  }, []);

  return (
    <>
      <a
        className="skip"
        href="#projects"
        onClick={(e) => {
          e.preventDefault();
          goToSection('projects');
        }}
      >
        Skip to projects
      </a>
      {moving && (
        <div className={`world ${ready ? 'ready' : ''}`} aria-hidden>
          <Guard onError={() => setMoving(false)}>
            <Suspense fallback={null}>
              <World onReady={onReady} />
            </Suspense>
          </Guard>
          <div className="wash day" />
          <div className="wash sky" />
          <div className="wash low" />
          <div className="wash dark" />
        </div>
      )}
      <Header onGlance={() => setGlance(true)} />
      {moving && <ThreadNav />}
      <main>
        <Home onReplay={moving ? playIntro : undefined} />
        <About />
        <Education />
        <Skills />
        <Projects />
        <Achievements moving={moving} />
        <Contact />
      </main>
      {moving && <KiteTail />}
      <ProjectSheet />
      <GlanceSheet open={glance} onClose={() => setGlance(false)} />
    </>
  );
}
