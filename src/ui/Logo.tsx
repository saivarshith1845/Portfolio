import { marks } from '../logos';

/** A project's mark on its own small kite. */
export function Logo({ id }: { id: string }) {
  const m = marks[id];
  return (
    <svg className="logo" viewBox="0 0 100 100" aria-hidden>
      <path d="M50 1 99 50 50 99 1 50Z" fill={m.base} />
      <g transform="translate(22 20) scale(.56)">
        {m.shapes.map((s, i) => (
          <path key={i} d={s.d} fill={s.fill ?? 'none'} stroke={s.stroke} strokeWidth={s.width} strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </g>
    </svg>
  );
}
