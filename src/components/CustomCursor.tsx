import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

export const CustomCursor: React.FC = () => {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  const [hoverState, setHoverState] = useState<'default' | 'interactive' | 'portrait' | 'accent'>('default');
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    const xDotTo = gsap.quickTo(dot, 'x', { duration: 0.08, ease: 'power3.out' });
    const yDotTo = gsap.quickTo(dot, 'y', { duration: 0.08, ease: 'power3.out' });

    const xRingTo = gsap.quickTo(ring, 'x', { duration: 0.22, ease: 'power3.out' });
    const yRingTo = gsap.quickTo(ring, 'y', { duration: 0.22, ease: 'power3.out' });

    let visibleFlag = false;

    const handleMouseMove = (e: MouseEvent) => {
      if (!visibleFlag) {
        visibleFlag = true;
        setIsVisible(true);
      }

      xDotTo(e.clientX);
      yDotTo(e.clientY);
      xRingTo(e.clientX);
      yRingTo(e.clientY);
    };

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      if (target.closest('[data-cursor="portrait"], #portrait-card')) {
        setHoverState('portrait');
      } else if (target.closest('[data-cursor="accent"]')) {
        setHoverState('accent');
      } else if (
        target.closest('a, button, [role="button"], input, select, textarea, [data-cursor="hover"]')
      ) {
        setHoverState('interactive');
      } else {
        setHoverState('default');
      }
    };

    const handleMouseLeave = () => {
      visibleFlag = false;
      setIsVisible(false);
    };

    const handleMouseEnter = () => {
      visibleFlag = true;
      setIsVisible(true);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseover', handleMouseOver, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseover', handleMouseOver);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
    };
  }, []);

  if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) {
    return null;
  }

  const isExpanded = hoverState !== 'default';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-50 transition-opacity duration-300 ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Precision Outer Ring */}
      <div
        ref={ringRef}
        className="fixed top-0 left-0 w-7 h-7 -ml-3.5 -mt-3.5 rounded-full border pointer-events-none transition-[transform,border-color,background-color] duration-200 ease-out"
        style={{
          transform: `scale(${hoverState === 'portrait' ? 1.8 : isExpanded ? 1.5 : 1})`,
          borderColor: isExpanded ? '#CCFF00' : 'rgba(245, 245, 245, 0.35)',
          backgroundColor: hoverState === 'portrait' ? 'rgba(204, 255, 0, 0.08)' : 'transparent',
        }}
      />

      {/* Core Dot */}
      <div
        ref={dotRef}
        className="fixed top-0 left-0 w-1.5 h-1.5 -ml-[3px] -mt-[3px] bg-[#CCFF00] rounded-full pointer-events-none transition-transform duration-150 ease-out"
        style={{
          transform: `scale(${isExpanded ? 1.35 : 1})`,
        }}
      />
    </div>
  );
};
