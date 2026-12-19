import gsap from 'gsap';
import { useEffect, useRef } from 'react';
import { sections } from '../content';
import { goToSection } from '../scroll';
import { story, useUi } from '../story';

const H = 420;
const at = (i: number) => 24 + (i / (sections.length - 1)) * (H - 48);
const bend = (y: number) => 14 + Math.sin((y / H) * Math.PI) * 7;
const rope = Array.from({ length: 31 }, (_, i) => `${i ? 'L' : 'M'}${bend((i / 30) * H).toFixed(1)} ${((i / 30) * H).toFixed(1)}`).join('');

/** Progress, drawn as the kite string: a knot per section and a kite that slides along it. */
export function ThreadNav() {
  const active = useUi((u) => u.section);
  const kite = useRef<SVGGElement>(null);
  const done = useRef<SVGPathElement>(null);

  useEffect(() => {
    const tick = () => {
      const y = at(Math.min(story.now, sections.length - 1));
      kite.current?.setAttribute('transform', `translate(${bend(y).toFixed(2)} ${y.toFixed(2)})`);
      done.current?.setAttribute('stroke-dashoffset', String(1 - y / H));
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  return (
    <nav className="thread" aria-label="Story progress">
      <svg width="28" height={H} viewBox={`0 0 28 ${H}`} aria-hidden>
        <path d={rope} className="rope" />
        <path ref={done} d={rope} pathLength={1} strokeDasharray="1" className="rope done" />
        <g ref={kite}>
          <path d="M0-10 8 0 0 10-8 0Z" className="marker" />
        </g>
      </svg>
      {sections.map((s, i) => (
        <button key={s.id} style={{ top: at(i) }} aria-current={i === active ? 'true' : undefined} onClick={() => goToSection(s.id)}>
          <span>{s.label}</span>
        </button>
      ))}
    </nav>
  );
}
