import React, { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  radius: number;
  depth: number;
  vx: number;
  vy: number;
  alpha: number;
  isLime: boolean;
  phase: number;
}

interface ContourWave {
  yRatio: number;
  amplitude: number;
  frequency: number;
  speed: number;
  phase: number;
  alpha: number;
  isLime: boolean;
  parallax: number;
}

export const AmbientCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let animId: number | null = null;
    let time = 0;

    // Smoothed pointer state (desktop only)
    const mouse = {
      x: width * 0.5,
      y: height * 0.4,
      targetX: width * 0.5,
      targetY: height * 0.4,
      active: false,
    };

    // Smoothed scroll state for continuous depth parallax
    let scrollY = window.scrollY;
    let targetScrollY = window.scrollY;

    let particles: Particle[] = [];

    const waves: ContourWave[] = [
      { yRatio: 0.2, amplitude: 36, frequency: 1.4, speed: 0.24, phase: 0.4, alpha: 0.045, isLime: false, parallax: 0.04 },
      { yRatio: 0.36, amplitude: 48, frequency: 1.1, speed: 0.18, phase: 1.8, alpha: 0.075, isLime: true, parallax: 0.06 },
      { yRatio: 0.54, amplitude: 42, frequency: 1.6, speed: 0.21, phase: 3.1, alpha: 0.04, isLime: false, parallax: 0.05 },
      { yRatio: 0.72, amplitude: 52, frequency: 1.25, speed: 0.16, phase: 4.5, alpha: 0.06, isLime: true, parallax: 0.07 },
      { yRatio: 0.86, amplitude: 32, frequency: 1.5, speed: 0.22, phase: 5.7, alpha: 0.038, isLime: false, parallax: 0.03 },
    ];

    const initParticles = () => {
      const count = isTouch ? 18 : 34;
      particles = Array.from({ length: count }, (_, idx) => {
        const depth = 0.25 + Math.random() * 0.75;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          radius: 0.8 + depth * 1.1,
          depth,
          vx: (Math.random() - 0.5) * 0.16 * depth,
          vy: -(0.08 + Math.random() * 0.18) * depth,
          alpha: 0.09 + depth * 0.16,
          isLime: idx % 6 === 0,
          phase: Math.random() * Math.PI * 2,
        };
      });
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initParticles();
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (isTouch) return;
      mouse.targetX = e.clientX;
      mouse.targetY = e.clientY;
      mouse.active = true;
    };

    const handleMouseLeave = () => {
      mouse.active = false;
    };

    const handleScroll = () => {
      targetScrollY = window.scrollY;
    };

    const drawFrame = (animate: boolean) => {
      if (animate) {
        time += 0.012;
        mouse.x += (mouse.targetX - mouse.x) * 0.06;
        mouse.y += (mouse.targetY - mouse.y) * 0.06;
        scrollY += (targetScrollY - scrollY) * 0.08;
      }

      ctx.clearRect(0, 0, width, height);

      const maxScroll = Math.max(1, document.documentElement.scrollHeight - height);
      const scrollProgress = Math.min(1, Math.max(0, scrollY / maxScroll));

      // 1. Subtle Drifting Volumetric Depth Fields (#111111 luminance + whisper-quiet #CCFF00)
      const light1X = width * (0.22 + Math.sin(time * 0.28) * 0.12 + scrollProgress * 0.15);
      const light1Y = height * (0.28 + Math.cos(time * 0.22) * 0.12);
      const grad1 = ctx.createRadialGradient(light1X, light1Y, 0, light1X, light1Y, Math.max(width, height) * 0.55);
      grad1.addColorStop(0, 'rgba(34, 34, 34, 0.38)');
      grad1.addColorStop(0.55, 'rgba(17, 17, 17, 0.18)');
      grad1.addColorStop(1, 'rgba(8, 8, 8, 0)');
      ctx.fillStyle = grad1;
      ctx.fillRect(0, 0, width, height);

      const limeLightX = width * (0.78 + Math.cos(time * 0.24) * 0.12 - scrollProgress * 0.2);
      const limeLightY = height * (0.35 + Math.sin(time * 0.19) * 0.18 + scrollProgress * 0.25);
      const gradLime = ctx.createRadialGradient(
        limeLightX,
        limeLightY,
        0,
        limeLightX,
        limeLightY,
        Math.max(width, height) * 0.45
      );
      gradLime.addColorStop(0, 'rgba(204, 255, 0, 0.038)');
      gradLime.addColorStop(0.5, 'rgba(204, 255, 0, 0.012)');
      gradLime.addColorStop(1, 'rgba(8, 8, 8, 0)');
      ctx.fillStyle = gradLime;
      ctx.fillRect(0, 0, width, height);

      // 2. Subtle Cursor Atmospheric Light (Desktop only)
      if (!isTouch && mouse.active) {
        const cursorGrad = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 320);
        cursorGrad.addColorStop(0, 'rgba(204, 255, 0, 0.045)');
        cursorGrad.addColorStop(0.45, 'rgba(245, 245, 245, 0.015)');
        cursorGrad.addColorStop(1, 'rgba(8, 8, 8, 0)');
        ctx.fillStyle = cursorGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // 3. Organic Flowing Architectural Contour Curves
      const segments = isTouch ? 18 : 28;
      waves.forEach((wave) => {
        const scrollShift = ((scrollY * wave.parallax) % (height * 0.35));
        const baseY = height * wave.yRatio - scrollShift * 0.35;

        ctx.beginPath();
        ctx.lineWidth = wave.isLime ? 1 : 0.85;
        ctx.strokeStyle = wave.isLime
          ? `rgba(204, 255, 0, ${wave.alpha})`
          : `rgba(245, 245, 245, ${wave.alpha})`;

        let prevX = 0;
        let prevY = baseY;

        for (let i = 0; i <= segments; i++) {
          const t = i / segments;
          let px = t * (width + 80) - 40;
          let py =
            baseY +
            Math.sin(t * Math.PI * 2 * wave.frequency + time * wave.speed + wave.phase) *
              wave.amplitude +
            Math.cos(t * Math.PI * 1.4 - time * wave.speed * 0.7) * (wave.amplitude * 0.4);

          // Gentle magnetic cursor warp
          if (!isTouch && mouse.active) {
            const dx = mouse.x - px;
            const dy = mouse.y - py;
            const dist = Math.hypot(dx, dy);
            const influence = 280;
            if (dist < influence && dist > 1) {
              const force = Math.pow(1 - dist / influence, 2) * 28;
              py += (dy / dist) * force;
              px += (dx / dist) * (force * 0.35);
            }
          }

          if (i === 0) {
            ctx.moveTo(px, py);
          } else {
            const midX = (prevX + px) * 0.5;
            const midY = (prevY + py) * 0.5;
            ctx.quadraticCurveTo(prevX, prevY, midX, midY);
          }

          prevX = px;
          prevY = py;
        }
        ctx.stroke();
      });

      // 4. Depth-Layered Floating Micro-Motes
      particles.forEach((p) => {
        if (animate) {
          p.x += p.vx + Math.sin(time * 0.8 + p.phase) * 0.08 * p.depth;
          p.y += p.vy;

          if (p.y < -12) p.y = height + 12;
          if (p.x < -12) p.x = width + 12;
          if (p.x > width + 12) p.x = -12;
        }

        // Scroll wrap parallax
        const parallaxY = ((p.y - scrollY * 0.08 * p.depth) % (height + 24) + (height + 24)) % (height + 24) - 12;
        let drawX = p.x;
        let drawY = parallaxY;

        if (!isTouch && mouse.active) {
          const dx = drawX - mouse.x;
          const dy = drawY - mouse.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 160 && dist > 1) {
            const push = (1 - dist / 160) * 14 * p.depth;
            drawX += (dx / dist) * push;
            drawY += (dy / dist) * push;
          }
        }

        ctx.beginPath();
        ctx.arc(drawX, drawY, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.isLime
          ? `rgba(204, 255, 0, ${(p.alpha * 1.4).toFixed(3)})`
          : `rgba(245, 245, 245, ${p.alpha.toFixed(3)})`;
        ctx.fill();
      });
    };

    const renderLoop = () => {
      if (document.hidden) {
        animId = null;
        return;
      }
      drawFrame(true);
      animId = requestAnimationFrame(renderLoop);
    };

    const handleVisibilityChange = () => {
      if (!document.hidden && !prefersReducedMotion && animId === null) {
        animId = requestAnimationFrame(renderLoop);
      } else if (document.hidden && animId !== null) {
        cancelAnimationFrame(animId);
        animId = null;
      }
    };

    resize();
    drawFrame(false);

    if (!prefersReducedMotion) {
      animId = requestAnimationFrame(renderLoop);
    }

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseleave', handleMouseLeave);
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (animId !== null) cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-0"
    />
  );
};
