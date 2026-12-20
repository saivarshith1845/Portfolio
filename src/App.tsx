import gsap from 'gsap';
import { Component, Suspense, lazy, useCallback, useEffect, useState, type ReactNode } from 'react';
import { sections, type SectionId } from './content';
import { printPage } from './print';
import { goToSection, startScroll } from './scroll';
import { setUi, story, useUi } from './story';
import { GlanceSheet, ProjectSheet } from './ui/Dialogs';
import { Header } from './ui/Header';
import { KiteTail } from './ui/KiteTail';
import { Play } from './ui/Play';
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

/**
 * The launch: the page folds itself into a kite and flies, then a city's worth
 * of kites writes the name in the sky and sets it down as the headline. Only
 * worth doing when the top of the story is in view.
 */
function launch(again = false) {
  flight?.kill();
  const root = document.documentElement, near = story.target < 0.2;
  root.classList.remove('opening');
  Object.assign(story, { fold: 1, name: 1, cover: 0 });
  if (!near) return;
  printPage();
  flight = gsap.timeline();
  if (again) flight.to(story, { cover: 1, duration: 0.25 });
  else Object.assign(story, { fold: 0, name: 0, cover: 1 });
  flight
    .call(() => {
      // the printed page is in place, so the words themselves can go
      Object.assign(story, { fold: 0, name: 0 });
      root.classList.add('opening');
    }, undefined, 0.32)
    .to(story, { fold: 1, duration: 4, ease: 'none' }, 0.36)
    .set(story, { cover: 0 })
    .to(story, { name: 1, duration: 5.2, ease: 'none' }, 1.9)
    .call(() => root.classList.remove('opening'), undefined, 1.9 + 5.2 * 0.765);
  // anyone in a hurry can scroll, tap or type straight past it
  const hurry = () => flight?.timeScale(6);
  for (const e of ['wheel', 'touchmove', 'keydown', 'pointerdown']) window.addEventListener(e, hurry, { once: true, passive: true });
}
let flight: gsap.core.Timeline | null = null;
// lets the capture and test scripts hold the launch still
if (import.meta.env.DEV) Object.assign(window, { story, gsap });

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
      const touch = e.pointerType === 'touch', root = document.documentElement.classList;
      // a finger only steers when there is a kite to steer
      if (touch && !root.contains('gaming') && !root.contains('steer')) return;
      story.pointerAt = performance.now();
      story.pointer.x = (e.clientX / innerWidth) * 2 - 1;
      // and flies it a little above the fingertip, where it can be seen
      story.pointer.y = Math.min(0.95, 1 - (e.clientY / innerHeight) * 2 + (touch ? 0.2 : 0));
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onMove, { passive: true });
    const id = location.hash.slice(1) as SectionId;
    if (sections.some((s) => s.id === id)) requestAnimationFrame(() => goToSection(id));
    return () => {
      stop();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
    };
  }, [moving]);

  const onReady = useCallback(() => {
    setUi({ ready: true });
    launch();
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
          <svg className="creases" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M50 0 100 50 50 100 0 50Z" pathLength={100} />
          </svg>
          <div className="wash day" />
          <div className="wash sky" />
          <div className="wash low" />
          <div className="wash dark" />
        </div>
      )}
      <Header onGlance={() => setGlance(true)} />
      {moving && <ThreadNav />}
      <main>
        <Home onReplay={moving ? () => launch(true) : undefined} />
        <About />
        <Education />
        <Skills />
        <Projects moving={moving} />
        <Achievements moving={moving} />
        <Contact />
      </main>
      {moving && <Play />}
      {moving && <KiteTail />}
      <ProjectSheet />
      <GlanceSheet open={glance} onClose={() => setGlance(false)} />
    </>
  );
}
