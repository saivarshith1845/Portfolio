import React, { useEffect, useRef } from 'react';

interface Particle3D {
  x: number;
  y: number;
  z: number;
  baseRadius: number;
  vx: number;
  vy: number;
  vz: number;
  isLime: boolean;
  phase: number;
}

interface LightTrail {
  yRatio: number;
  z: number;
  progress: number;
  speed: number;
  length: number;
  amplitude: number;
  phase: number;
  isLime: boolean;
  alpha: number;
}

// Fast deterministic multi-octave field for smooth 3D surface elevation
const fieldNoise = (nx: number, ny: number, t: number): number => {
  const o1 = Math.sin(nx * 2.5 + t * 0.42) * Math.cos(ny * 2.1 - t * 0.3);
  const o2 = Math.sin((nx * 1.8 - ny * 2.2) * 2.0 + t * 0.55) * 0.5;
  const o3 = Math.cos((nx * 3.1 + ny * 1.6) * 1.6 - t * 0.35) * 0.25;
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

    // 3D Perspective Camera state (desktop mouse parallax + scroll tilt)
    const cam = {
      rotX: 0,
      rotY: 0,
      targetRotX: 0,
      targetRotY: 0,
    };

    const mouse = {
      x: width * 0.5,
      y: height * 0.4,
      targetX: width * 0.5,
      targetY: height * 0.4,
      active: false,
      strength: 0,
    };

    let lastRawScrollY = window.scrollY;
    let scrollY = window.scrollY;
    let scrollVelocity = 0;

    let particles: Particle3D[] = [];

    const trails: LightTrail[] = [
      { yRatio: 0.22, z: 220, progress: 0.12, speed: 0.0013, length: 0.24, amplitude: 24, phase: 0.7, isLime: false, alpha: 0.11 },
      { yRatio: 0.46, z: 140, progress: 0.58, speed: 0.0011, length: 0.28, amplitude: 30, phase: 2.2, isLime: true, alpha: 0.12 },
      { yRatio: 0.68, z: 320, progress: 0.82, speed: 0.0012, length: 0.22, amplitude: 26, phase: 3.9, isLime: false, alpha: 0.09 },
      { yRatio: 0.84, z: 260, progress: 0.34, speed: 0.0010, length: 0.26, amplitude: 22, phase: 5.1, isLime: false, alpha: 0.085 },
    ];

    const Z_NEAR = 80;
    const Z_FAR = 920;

    const initParticles = () => {
      const compact = isTouch || width < 768;
      const count = compact ? 14 : 46;
      particles = Array.from({ length: count }, (_, idx) => ({
        x: (Math.random() - 0.5) * 1800,
        y: (Math.random() - 0.5) * 1200,
        z: Z_NEAR + Math.random() * (Z_FAR - Z_NEAR),
        baseRadius: 0.9 + Math.random() * 1.1,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -(0.08 + Math.random() * 0.2),
        vz: (Math.random() - 0.5) * 0.18,
        isLime: idx % 7 === 0,
        phase: Math.random() * Math.PI * 2,
      }));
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

    const handlePointerMove = (e: PointerEvent) => {
      if (isTouch || (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen')) return;
      mouse.targetX = e.clientX;
      mouse.targetY = e.clientY;
      mouse.active = true;

      const normX = (e.clientX / width - 0.5) * 2;
      const normY = (e.clientY / height - 0.5) * 2;
      cam.targetRotY = normX * 0.11;
      cam.targetRotX = -normY * 0.075;
    };

    const handlePointerLeave = () => {
      mouse.active = false;
      cam.targetRotX = 0;
      cam.targetRotY = 0;
    };

    // Project 3D world point -> 2D screen point with perspective camera rotation
    const project3D = (
      wx: number,
      wy: number,
      wz: number,
      cosX: number,
      sinX: number,
      cosY: number,
      sinY: number,
      focal: number
    ) => {
      // Yaw around Y
      const x1 = wx * cosY - wz * sinY;
      const z1 = wx * sinY + wz * cosY;
      // Pitch around X
      const y2 = wy * cosX - z1 * sinX;
      const z2 = wy * sinX + z1 * cosX;

      const depth = z2 + focal;
      if (depth <= 20) return null;

      const scale = focal / depth;
      return {
        x: width * 0.5 + x1 * scale,
        y: height * 0.5 + y2 * scale,
        scale,
        depth,
      };
    };

    const drawFrame = (animate: boolean) => {
      if (animate) {
        const rawScroll = window.scrollY;
        const delta = Math.max(-60, Math.min(60, rawScroll - lastRawScrollY));
        lastRawScrollY = rawScroll;

        scrollVelocity += (delta - scrollVelocity) * 0.12;
        if (Math.abs(scrollVelocity) < 0.02) scrollVelocity = 0;

        scrollY += (rawScroll - scrollY) * 0.12;

        const speedBoost = 1 + Math.min(Math.abs(scrollVelocity) * 0.045, 1.35);
        time += 0.011 * speedBoost;

        mouse.x += (mouse.targetX - mouse.x) * 0.065;
        mouse.y += (mouse.targetY - mouse.y) * 0.065;
        mouse.strength += ((mouse.active ? 1 : 0) - mouse.strength) * 0.06;

        cam.rotX += (cam.targetRotX - scrollVelocity * 0.0009 - cam.rotX) * 0.055;
        cam.rotY += (cam.targetRotY - cam.rotY) * 0.055;
      }

      ctx.clearRect(0, 0, width, height);

      const maxScroll = Math.max(1, document.documentElement.scrollHeight - height);
      const scrollProgress = Math.min(1, Math.max(0, scrollY / maxScroll));
      const sectionPulse = Math.sin(scrollProgress * Math.PI * 5) * 0.5 + 0.5;
      const focal = Math.max(width, height) * 0.72;

      const cosX = Math.cos(cam.rotX);
      const sinX = Math.sin(cam.rotX);
      const cosY = Math.cos(cam.rotY);
      const sinY = Math.sin(cam.rotY);

      // 1. Subtle 3D Layered Fluid Waves (low-contrast depth bands)
      const compact = isTouch || width < 768;
      const waveRows = compact
        ? [{ yRatio: 0.52, amp: 36, freq: 1.0, speed: 0.12, phase: 0.4, alpha: 0.012, isLime: false }]
        : [
            { yRatio: 0.36, amp: 42, freq: 1.1, speed: 0.14, phase: 0.4, alpha: 0.014, isLime: false },
            { yRatio: 0.62, amp: 52, freq: 0.9, speed: 0.11, phase: 2.2, alpha: 0.011, isLime: true },
          ];
      const waveSegs = compact ? 10 : 20;
      waveRows.forEach((fw) => {
        const baseY = height * fw.yRatio - ((scrollY * 0.025) % (height * 0.16));
        ctx.beginPath();
        ctx.moveTo(-40, height + 40);
        for (let i = 0; i <= waveSegs; i++) {
          const t = i / waveSegs;
          const px = t * (width + 80) - 40;
          const n = fieldNoise(t * fw.freq, fw.yRatio, time * fw.speed + fw.phase);
          const py = baseY + n * fw.amp + (t - 0.5) * (scrollVelocity * 0.35);
          ctx.lineTo(px, py);
        }
        ctx.lineTo(width + 40, height + 40);
        ctx.closePath();
        ctx.fillStyle = fw.isLime
          ? `rgba(204, 255, 0, ${(fw.alpha * (0.85 + sectionPulse * 0.3)).toFixed(4)})`
          : `rgba(245, 245, 245, ${fw.alpha.toFixed(4)})`;
        ctx.fill();
      });

      // 2. Soft Eased Cursor Light (Desktop only — restrained, no neon bloom)
      if (!isTouch && mouse.strength > 0.01) {
        const cGrad = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 240);
        cGrad.addColorStop(0, `rgba(204, 255, 0, ${(0.04 * mouse.strength).toFixed(4)})`);
        cGrad.addColorStop(0.5, `rgba(245, 245, 245, ${(0.01 * mouse.strength).toFixed(4)})`);
        cGrad.addColorStop(1, 'rgba(8, 8, 8, 0)');
        ctx.fillStyle = cGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // 3. 3D Perspective Topographic Lattice & Moving Contours
      const rows = compact ? 4 : 8;
      const cols = compact ? 14 : 26;
      const gridWidth3D = Math.max(width * 1.45, 1400);
      const gridDepth3D = 640;

      for (let r = 0; r < rows; r++) {
        const rNorm = r / (rows - 1);
        const isLimeRidge = r === 2 || r === 5;
        const wzBase = -gridDepth3D * 0.3 + rNorm * gridDepth3D;
        const wyBase = -height * 0.38 + rNorm * height * 0.88 - ((scrollY * (0.04 + rNorm * 0.04)) % 140);

        ctx.beginPath();
        ctx.lineWidth = isLimeRidge ? 0.95 : 0.72;
        const ridgeAlpha = isLimeRidge
          ? (0.065 + sectionPulse * 0.025) * (1 - rNorm * 0.25)
          : 0.046 * (1 - rNorm * 0.35);

        ctx.strokeStyle = isLimeRidge
          ? `rgba(204, 255, 0, ${ridgeAlpha.toFixed(3)})`
          : `rgba(245, 245, 245, ${ridgeAlpha.toFixed(3)})`;

        let started = false;
        let prevX = 0;
        let prevY = 0;

        for (let c = 0; c <= cols; c++) {
          const cNorm = c / cols;
          const wx = (cNorm - 0.5) * gridWidth3D;
          const elev = fieldNoise(cNorm * 2.1, rNorm * 1.8 + scrollProgress * 0.8, time * 0.45) * 58;
          const wy = wyBase + elev;
          const wz = wzBase + Math.sin(cNorm * Math.PI * 2 + time * 0.25 + r) * 32;

          const p = project3D(wx, wy, wz, cosX, sinX, cosY, sinY, focal);
          if (!p) continue;

          let sx = p.x;
          let sy = p.y;

          // Desktop cursor soft deflection in screen space
          if (!isTouch && mouse.strength > 0.01) {
            const dx = sx - mouse.x;
            const dy = sy - mouse.y;
            const dist = Math.hypot(dx, dy);
            const influence = 240;
            if (dist < influence && dist > 1) {
              const bend = Math.pow(1 - dist / influence, 2) * 22 * mouse.strength;
              sy += (dy / dist) * bend;
              sx += (dx / dist) * (bend * 0.25);
            }
          }

          if (!started) {
            ctx.moveTo(sx, sy);
            started = true;
          } else {
            const midX = (prevX + sx) * 0.5;
            const midY = (prevY + sy) * 0.5;
            ctx.quadraticCurveTo(prevX, prevY, midX, midY);
          }

          prevX = sx;
          prevY = sy;
        }
        ctx.stroke();
      }

      // Subtle 3D cross-rib meridians (desktop only)
      if (!compact) {
        const meridianCols = [0.16, 0.38, 0.62, 0.84];
        meridianCols.forEach((cNorm) => {
          ctx.beginPath();
          ctx.lineWidth = 0.6;
          ctx.strokeStyle = 'rgba(245, 245, 245, 0.025)';
          let started = false;
          for (let r = 0; r < rows; r++) {
            const rNorm = r / (rows - 1);
            const wzBase = -gridDepth3D * 0.3 + rNorm * gridDepth3D;
            const wyBase = -height * 0.38 + rNorm * height * 0.88 - ((scrollY * (0.04 + rNorm * 0.04)) % 140);
            const wx = (cNorm - 0.5) * gridWidth3D;
            const elev = fieldNoise(cNorm * 2.1, rNorm * 1.8 + scrollProgress * 0.8, time * 0.45) * 58;
            const wz = wzBase + Math.sin(cNorm * Math.PI * 2 + time * 0.25 + r) * 32;
            const p = project3D(wx, wyBase + elev, wz, cosX, sinX, cosY, sinY, focal);
            if (!p) continue;
            if (!started) {
              ctx.moveTo(p.x, p.y);
              started = true;
            } else {
              ctx.lineTo(p.x, p.y);
            }
          }
          ctx.stroke();
        });
      }

      // 4. Organic Flowing Light Trails at Distinct Depth Planes
      const activeTrails = compact ? trails.slice(0, 2) : trails;
      activeTrails.forEach((trail, idx) => {
        if (animate) {
          const velocityFactor = 1 + Math.min(Math.abs(scrollVelocity) * 0.03, 0.9);
          trail.progress += trail.speed * velocityFactor;
          if (trail.progress > 1 + trail.length) {
            trail.progress = -trail.length;
          }
        }

        const startT = trail.progress - trail.length;
        const endT = trail.progress;
        const steps = 14;
        const depthScale = focal / (focal + trail.z);
        const baseY = height * trail.yRatio - ((scrollY * 0.045 * depthScale) % (height * 0.2));

        const x0 = startT * width + cam.rotY * -120 * depthScale;
        const x1 = endT * width + cam.rotY * -120 * depthScale;
        const y0 = baseY + fieldNoise(startT * 1.6, idx * 0.9, time * 0.4) * trail.amplitude;
        const y1 = baseY + fieldNoise(endT * 1.6, idx * 0.9, time * 0.4) * trail.amplitude;

        const grad = ctx.createLinearGradient(x0, y0, x1, y1);
        const rgb = trail.isLime ? '204, 255, 0' : '245, 245, 245';
        grad.addColorStop(0, `rgba(${rgb}, 0)`);
        grad.addColorStop(0.55, `rgba(${rgb}, ${trail.alpha})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);

        ctx.beginPath();
        ctx.lineWidth = (trail.isLime ? 1.2 : 0.9) * depthScale;
        ctx.strokeStyle = grad;

        for (let s = 0; s <= steps; s++) {
          const u = startT + (s / steps) * trail.length;
          const px = u * width + cam.rotY * -120 * depthScale;
          const py =
            baseY +
            fieldNoise(u * 1.6, idx * 0.9 + trail.phase * 0.1, time * 0.4) * trail.amplitude +
            cam.rotX * 90 * depthScale;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      });

      // 5. True 3D Depth-Projected Floating Particles
      particles.forEach((p) => {
        if (animate) {
          const driftBoost = 1 + Math.min(Math.abs(scrollVelocity) * 0.04, 1.15);
          p.x += (p.vx + Math.sin(time * 0.65 + p.phase) * 0.09) * driftBoost;
          p.y += p.vy * driftBoost - scrollVelocity * 0.14;
          p.z += p.vz - scrollVelocity * 0.35;

          if (p.z < Z_NEAR) p.z = Z_FAR;
          if (p.z > Z_FAR) p.z = Z_NEAR;
          if (p.x < -950) p.x = 950;
          if (p.x > 950) p.x = -950;
          if (p.y < -650) p.y = 650;
          if (p.y > 650) p.y = -650;
        }

        const proj = project3D(p.x, p.y, p.z - 220, cosX, sinX, cosY, sinY, focal);
        if (!proj) return;

        let drawX = proj.x;
        let drawY = proj.y;

        if (drawX < -20 || drawX > width + 20 || drawY < -20 || drawY > height + 20) return;

        // Soft desktop cursor repulsion
        if (!isTouch && mouse.strength > 0.01) {
          const dx = drawX - mouse.x;
          const dy = drawY - mouse.y;
          const dist = Math.hypot(dx, dy);
          const repulseRadius = 150;
          if (dist < repulseRadius && dist > 1) {
            const push = Math.pow(1 - dist / repulseRadius, 2) * 18 * proj.scale * mouse.strength;
            drawX += (dx / dist) * push;
            drawY += (dy / dist) * push;
          }
        }

        const depthFactor = Math.max(0.15, Math.min(1, 1 - (p.z - Z_NEAR) / (Z_FAR - Z_NEAR)));
        const twinkle = 0.84 + Math.sin(time * 1.4 + p.phase) * 0.16;
        const alpha = (0.06 + depthFactor * 0.22) * twinkle;
        const radius = Math.max(0.5, p.baseRadius * proj.scale * 0.95);

        ctx.beginPath();
        ctx.arc(drawX, drawY, radius, 0, Math.PI * 2);
        ctx.fillStyle = p.isLime
          ? `rgba(204, 255, 0, ${Math.min(0.45, alpha * 1.6).toFixed(3)})`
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
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (animId !== null) cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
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
