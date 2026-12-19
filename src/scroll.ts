import gsap from 'gsap';
import Lenis from 'lenis';
import { sections, type SectionId } from './content';
import { clamp, setUi, story } from './story';

/** Where each section's scene is fully composed, for links that jump to it. */
const landing: Record<SectionId, number> = { home: 0, about: 0.55, education: 0.6, skills: 0.16, projects: 0.27, achievements: 0.38, contact: 0.36 };

let lenis: Lenis | null = null;
let tops: number[] = [];
let spans: number[] = [];

function measure() {
  const els = sections.map((s) => document.getElementById(s.id)!);
  tops = els.map((e) => e.getBoundingClientRect().top + window.scrollY);
  spans = els.map((e) => e.offsetHeight);
}

function read() {
  if (!tops.length) return;
  const y = window.scrollY;
  let i = 0;
  while (i < tops.length - 1 && y >= tops[i + 1]) i++;
  story.target = i + clamp((y - tops[i]) / spans[i]);
  const night = story.target > 3.97;
  const section = Math.min(sections.length - 1, Math.floor(story.target + 0.06));
  setUi({ section, night });
  const root = document.documentElement;
  root.classList.toggle('night', night);
  if (root.dataset.part !== String(section)) root.dataset.part = String(section);
}

interface Beat {
  el: HTMLElement;
  from: number;
  to: number;
}
const beats = new Set<Beat>();

/** Show a block of words while the story is between two points. */
export function addBeat(el: HTMLElement, from: number, to: number) {
  const b = { el, from, to };
  beats.add(b);
  // anything focused by keyboard brings its own scene along
  const onFocus = () => {
    if (story.target < from || story.target > to) goTo((Math.max(from, 0) + Math.min(to, sections.length - 0.64)) / 2, true);
  };
  el.addEventListener('focusin', onFocus);
  return () => {
    beats.delete(b);
    el.removeEventListener('focusin', onFocus);
  };
}

function showBeats() {
  const s = story.now;
  for (const { el, from, to } of beats) {
    const on = s >= from && s <= to;
    if (on !== el.classList.contains('on')) el.classList.toggle('on', on);
    if (on) {
      const mid = (Math.max(from, 0) + Math.min(to, 6.4)) / 2;
      el.style.setProperty('--drift', `${((mid - s) * 70).toFixed(1)}px`);
    }
  }
}

export function startScroll() {
  lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 0.95 });
  const tick = (time: number) => {
    lenis?.raf(time * 1000);
    read();
    showBeats();
  };
  measure();
  read();
  story.now = story.target;
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  const ro = new ResizeObserver(measure);
  ro.observe(document.body);
  return () => {
    gsap.ticker.remove(tick);
    ro.disconnect();
    lenis?.destroy();
    lenis = null;
    tops = [];
  };
}

export function pauseScroll(paused: boolean) {
  if (paused) lenis?.stop();
  else lenis?.start();
}

/** Scroll to a story position, such as 4.5. */
export function goTo(at: number, quick = false) {
  if (!tops.length) return;
  const i = Math.min(sections.length - 1, Math.floor(at));
  const y = tops[i] + (at - i) * spans[i];
  if (lenis) lenis.scrollTo(y, { force: true, duration: quick ? 0.6 : clamp(Math.abs(at - story.target) * 0.7, 1, 3.2) });
  else window.scrollTo({ top: y });
}

export function goToSection(id: SectionId) {
  if (tops.length) goTo(sections.findIndex((s) => s.id === id) + landing[id]);
  else document.getElementById(id)?.scrollIntoView();
  history.replaceState(null, '', id === 'home' ? location.pathname + location.search : `#${id}`);
}
