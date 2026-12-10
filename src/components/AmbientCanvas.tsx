import React, { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  radius: number;
  tier: 0 | 1 | 2;
  depth: number;
  vx: number;
  vy: number;
  alpha: number;
  isLime: boolean;
  phase: number;
}

interface LightTrail {
  yRatio: number;
  progress: number;
  speed: number;
  length: number;
  amplitude: number;
  phase: number;
  isLime: boolean;
  alpha: number;
}

interface FluidWave {
  yRatio: number;
  amplitude: number;
  frequency: number;
  speed: number;
  phase: number;
  alpha: number;
  isLime: boolean;
}

// Fast deterministic multi-octave field for smooth topographic drift
const fieldNoise = (nx: number, ny: number, t: number): number => {
  const o1 = Math.sin(nx * 2.7 + t * 0.45) * Math.cos(ny * 2.3 - t * 0.32);
  const o2 = Math.sin((nx * 1.9 - ny * 2.1) * 2.2 + t * 0.6) * 0.5;
  const o3 = Math.cos((nx * 3.4 + ny * 1.7) * 1.8 - t * 0.38) * 0.25;
  return (o1 + o2 + o3) / 1.75;
};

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

    // Desktop-only smoothed pointer state
    const mouse = {
      x: width * 0.5,
      y: height * 0.4,
      targetX: width * 0.5,
      targetY: height * 0.4,
      active: false,
      strength: 0,
    };

    // Scroll & smoothed velocity state
    let lastRawScrollY = window.scrollY;
    let scrollY = window.scrollY;
    let scrollVelocity = 0;

    let particles: Particle[] = [];

    const fluidWaves: FluidWave[] = [
      { yRatio: 0.34, amplitude: 44, frequency: 1.1, speed: 0.14, phase: 0.3, alpha: 0.015, isLime: false },
      { yRatio: 0.58, amplitude: 56, frequency: 0.85, speed: 0.11, phase: 2.1, alpha: 0.012, isLime: true },
      { yRatio: 0.78, amplitude: 38, frequency: 1.3, speed: 0.16, phase: 4.0, alpha: 0.014, isLime: false },
    ];

    const contourConfigs = [
      { yRatio: 0.14, amp: 28, alpha: 0.036, isLime: false, parallax: 0.03 },
      { yRatio: 0.26, amp: 38, alpha: 0.075, isLime: true, parallax: 0.045 },
      { yRatio: 0.40, amp: 34, alpha: 0.042, isLime: false, parallax: 0.055 },
      { yRatio: 0.54, amp: 42, alpha: 0.038, isLime: false, parallax: 0.065 },
      { yRatio: 0.67, amp: 40, alpha: 0.085, isLime: true, parallax: 0.075 },
      { yRatio: 0.80, amp: 32, alpha: 0.042, isLime: false, parallax: 0.05 },
      { yRatio: 0.91, amp: 26, alpha: 0.032, isLime: false, parallax: 0.035 },
    ];

    const trails: LightTrail[] = [
      { yRatio: 0.22, progress: 0.12, speed: 0.0014, length: 0.24, amplitude: 24, phase: 0.7, isLime: false, alpha: 0.12 },
      { yRatio: 0.44, progress: 0.58, speed: 0.0011, length: 0.28, amplitude: 30, phase: 2.2, isLime: true, alpha: 0.13 },
      { yRatio: 0.64, progress: 0.82, speed: 0.0013, length: 0.22, amplitude: 26, phase: 3.9, isLime: false, alpha: 0.10 },
      { yRatio: 0.81, progress: 0.34, speed: 0.0010, length: 0.26, amplitude: 22, phase: 5.1, isLime: false, alpha: 0.09 },
    ];

    const initParticles = () => {
      const count = isTouch ? 18 : 36;
      particles = Array.from({ length: count }, (_, idx) => {
        const tier = (idx % 3) as 0 | 1 | 2;
        const depth = tier === 0 ? 0.3 : tier === 1 ? 0.62 : 1.0;
        const radius = tier === 0 ? 0.65 : tier === 1 ? 1.05 : 1.5;
        const alpha = tier === 0 ? 0.08 : tier === 1 ? 0.14 : 0.22;

        return {
          x: Math.random() * width,
          y: Math.random() * height,
          radius,
          tier,
          depth,
          vx: (Math.random() - 0.5) * 0.14 * depth,
          vy: -(0.06 + Math.random() * 0.16) * depth,
          alpha,
          isLime: idx % 7 === 0,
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

    const drawFrame = (animate: boolean) => {
      if (animate) {
        const rawScroll = window.scrollY;
        const delta = Math.max(-60, Math.min(60, rawScroll - lastRawScrollY));
        lastRawScrollY = rawScroll;

        // Scroll velocity eases back smoothly when scrolling stops
        scrollVelocity += (delta - scrollVelocity) * 0.12;
        if (Math.abs(scrollVelocity) < 0.02) scrollVelocity = 0;

        scrollY += (rawScroll - scrollY) * 0.12;

        const speedBoost = 1 + Math.min(Math.abs(scrollVelocity) * 0.045, 1.35);
        time += 0.011 * speedBoost;

        mouse.x += (mouse.targetX - mouse.x) * 0.065;
        mouse.y += (mouse.targetY - mouse.y) * 0.065;
        mouse.strength += ((mouse.active ? 1 : 0) - mouse.strength) * 0.06;
      }

      ctx.clearRect(0, 0, width, height);

      const maxScroll = Math.max(1, document.documentElement.scrollHeight - height);
      const scrollProgress = Math.min(1, Math.max(0, scrollY / maxScroll));

      // Subtle per-section atmospheric shift (continuous across Hero -> Contact)
      const sectionPulse = Math.sin(scrollProgress * Math.PI * 5) * 0.5 + 0.5;
      const velocityTilt = scrollVelocity * 0.45;

      // 1. Subtle Fluid Layered Waves (very low contrast structural depth)
      const waveSegments = isTouch ? 14 : 22;
      fluidWaves.forEach((fw) => {
        const baseY = height * fw.yRatio - ((scrollY * 0.03) % (height * 0.18));
        ctx.beginPath();
        ctx.moveTo(-40, height + 40);

        for (let i = 0; i <= waveSegments; i++) {
          const t = i / waveSegments;
          const px = t * (width + 80) - 40;
          const n = fieldNoise(t * fw.frequency, fw.yRatio, time * fw.speed + fw.phase);
          const py = baseY + n * fw.amplitude + (t - 0.5) * velocityTilt;
          ctx.lineTo(px, py);
        }

        ctx.lineTo(width + 40, height + 40);
        ctx.closePath();
        ctx.fillStyle = fw.isLime
          ? `rgba(204, 255, 0, ${(fw.alpha * (0.85 + sectionPulse * 0.3)).toFixed(4)})`
          : `rgba(245, 245, 245, ${fw.alpha.toFixed(4)})`;
        ctx.fill();
      });

      // 2. Soft Eased Cursor Light (Desktop only — restrained, no neon glow)
      if (!isTouch && mouse.strength > 0.01) {
        const radius = 260;
        const cGrad = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, radius);
        cGrad.addColorStop(0, `rgba(204, 255, 0, ${(0.042 * mouse.strength).toFixed(4)})`);
        cGrad.addColorStop(0.5, `rgba(245, 245, 245, ${(0.012 * mouse.strength).toFixed(4)})`);
        cGrad.addColorStop(1, 'rgba(8, 8, 8, 0)');
        ctx.fillStyle = cGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // 3. Evolving Topographic Contour Patterns (Noise-driven + cursor bending)
      const contourSegments = isTouch ? 20 : 34;
      contourConfigs.forEach((cfg, idx) => {
        const scrollShift = (scrollY * cfg.parallax) % (height * 0.28);
        const baseY = height * cfg.yRatio - scrollShift * 0.45;
        const rowSeed = idx * 0.73 + scrollProgress * 0.9;

        ctx.beginPath();
        ctx.lineWidth = cfg.isLime ? 0.95 : 0.75;
        const dynamicAlpha = cfg.isLime
          ? cfg.alpha * (0.85 + sectionPulse * 0.3)
          : cfg.alpha;
        ctx.strokeStyle = cfg.isLime
          ? `rgba(204, 255, 0, ${dynamicAlpha.toFixed(3)})`
          : `rgba(245, 245, 245, ${dynamicAlpha.toFixed(3)})`;

        let prevX = 0;
        let prevY = baseY;

        for (let i = 0; i <= contourSegments; i++) {
          const t = i / contourSegments;
          let px = t * (width + 80) - 40;
          const n = fieldNoise(t * 1.8, rowSeed, time * 0.45);
          let py = baseY + n * cfg.amp + (t - 0.5) * velocityTilt;

          // Smooth cursor falloff deflection (desktop only)
          if (!isTouch && mouse.strength > 0.01) {
            const dx = px - mouse.x;
            const dy = py - mouse.y;
            const dist = Math.hypot(dx, dy);
            const influence = 260;
            if (dist < influence && dist > 1) {
              const falloff = Math.pow(1 - dist / influence, 2) * mouse.strength;
              const bend = falloff * 24;
              py += (dy / dist) * bend;
              px += (dx / dist) * (bend * 0.25);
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

      // 4. Organic Flowing Light Trails (smooth head/tail fade)
      trails.forEach((trail, idx) => {
        if (animate) {
          const velocityFactor = 1 + Math.min(Math.abs(scrollVelocity) * 0.03, 0.9);
          trail.progress += trail.speed * velocityFactor;
          if (trail.progress > 1 + trail.length) {
            trail.progress = -trail.length;
          }
        }

        const startT = trail.progress - trail.length;
        const endT = trail.progress;
        const steps = 16;

        const x0 = startT * width;
        const x1 = endT * width;
        const baseY = height * trail.yRatio - ((scrollY * 0.05) % (height * 0.22));
        const y0 = baseY + fieldNoise(startT * 1.6, idx * 0.9, time * 0.4) * trail.amplitude;
        const y1 = baseY + fieldNoise(endT * 1.6, idx * 0.9, time * 0.4) * trail.amplitude;

        const grad = ctx.createLinearGradient(x0, y0, x1, y1);
        const rgb = trail.isLime ? '204, 255, 0' : '245, 245, 245';
        grad.addColorStop(0, `rgba(${rgb}, 0)`);
        grad.addColorStop(0.55, `rgba(${rgb}, ${trail.alpha})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);

        ctx.beginPath();
        ctx.lineWidth = trail.isLime ? 1.25 : 1.0;
        ctx.strokeStyle = grad;

        for (let s = 0; s <= steps; s++) {
          const u = startT + (s / steps) * trail.length;
          const px = u * width;
          const py =
            baseY +
            fieldNoise(u * 1.6, idx * 0.9 + trail.phase * 0.1, time * 0.4) * trail.amplitude +
            (u - 0.5) * velocityTilt * 0.6;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      });

      // 5. Depth-Parallax Fine Floating Particles
      particles.forEach((p) => {
        if (animate) {
          const driftBoost = 1 + Math.min(Math.abs(scrollVelocity) * 0.04, 1.1);
          p.x += (p.vx + Math.sin(time * 0.7 + p.phase) * 0.07 * p.depth) * driftBoost;
          p.y += p.vy * driftBoost - scrollVelocity * 0.05 * p.depth;

          if (p.y < -12) p.y = height + 12;
          if (p.y > height + 12) p.y = -12;
          if (p.x < -12) p.x = width + 12;
          if (p.x > width + 12) p.x = -12;
        }

        let drawX = p.x;
        let drawY = p.y;

        // Soft desktop cursor repulsion with smooth quadratic falloff
        if (!isTouch && mouse.strength > 0.01) {
          const dx = drawX - mouse.x;
          const dy = drawY - mouse.y;
          const dist = Math.hypot(dx, dy);
          const repulseRadius = 150;
          if (dist < repulseRadius && dist > 1) {
            const push = Math.pow(1 - dist / repulseRadius, 2) * 18 * p.depth * mouse.strength;
            drawX += (dx / dist) * push;
            drawY += (dy / dist) * push;
          }
        }

        const twinkle = 0.85 + Math.sin(time * 1.4 + p.phase) * 0.15;
        const alpha = p.alpha * twinkle;

        ctx.beginPath();
        ctx.arc(drawX, drawY, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.isLime
          ? `rgba(204, 255, 0, ${Math.min(0.42, alpha * 1.5).toFixed(3)})`
          : `rgba(245, 245, 245, ${alpha.toFixed(3)})`;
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
        lastRawScrollY = window.scrollY;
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
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (animId !== null) cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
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
