import { useEffect, useRef, type ReactNode } from 'react';
import { addBeat } from '../scroll';

/** A block of words that is on screen between two points in the story. */
export function Beat({ from, to, className = '', children }: { from: number; to: number; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => addBeat(ref.current!, from, to), [from, to]);
  return (
    <div ref={ref} className={`beat ${className}`}>
      {children}
    </div>
  );
}
