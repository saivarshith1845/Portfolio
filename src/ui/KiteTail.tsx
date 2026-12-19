import gsap from 'gsap';
import { useEffect, useRef } from 'react';

const N = 12, SEG = 8;

/**
 * The pointer is a small kite (a CSS cursor, so it never lags). This draws the
 * string and bows that trail behind it.
 */
export function KiteTail() {
  const svg = useRef<SVGSVGElement>(null);
  const line = useRef<SVGPathElement>(null);
  const bows = useRef<(SVGPathElement | null)[]>([]);

  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const p = Array.from({ length: N }, () => ({ x: -100, y: -100 }));
    const at = { x: -100, y: -100, seen: false };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      at.x = e.clientX + 18;
      at.y = e.clientY + 18;
      if (!at.seen) p.forEach((q) => ((q.x = at.x), (q.y = at.y)));
      at.seen = true;
      svg.current?.classList.add('on');
    };
    const leave = () => {
      at.seen = false;
      svg.current?.classList.remove('on');
    };
    const tick = (time: number, ms: number) => {
      if (!at.seen) return;
      const dt = Math.min(ms, 33) / 1000;
      p[0].x = at.x;
      p[0].y = at.y;
      for (let i = 1; i < N; i++) {
        const q = p[i], o = p[i - 1];
        q.x += (26 + Math.sin(time * 3.2 - i * 0.6) * 60) * dt;
        q.y += 120 * dt;
        const dx = q.x - o.x, dy = q.y - o.y, l = Math.hypot(dx, dy);
        if (l > SEG) {
          q.x = o.x + (dx / l) * SEG;
          q.y = o.y + (dy / l) * SEG;
        }
      }
      let d = `M${p[0].x.toFixed(1)} ${p[0].y.toFixed(1)}`;
      for (let i = 1; i < N - 1; i++) d += `Q${p[i].x.toFixed(1)} ${p[i].y.toFixed(1)} ${((p[i].x + p[i + 1].x) / 2).toFixed(1)} ${((p[i].y + p[i + 1].y) / 2).toFixed(1)}`;
      line.current?.setAttribute('d', d);
      [4, 7, 10].forEach((k, i) => {
        const a = (Math.atan2(p[k].y - p[k - 1].y, p[k].x - p[k - 1].x) * 180) / Math.PI;
        bows.current[i]?.setAttribute('transform', `translate(${p[k].x.toFixed(1)} ${p[k].y.toFixed(1)}) rotate(${a.toFixed(0)})`);
      });
    };
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    gsap.ticker.add(tick);
    return () => {
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
      gsap.ticker.remove(tick);
    };
  }, []);

  return (
    <svg ref={svg} className="kite-tail" aria-hidden>
      <path ref={line} />
      {['#f2a900', '#d81b60', '#f2a900'].map((c, i) => (
        <path key={i} ref={(e) => void (bows.current[i] = e)} d="M0 0L-3-5H3ZM0 0L-3 5H3Z" fill={c} className="bow" />
      ))}
    </svg>
  );
}
