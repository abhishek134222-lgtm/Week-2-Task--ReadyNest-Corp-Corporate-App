import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { useTheme } from '../context/ThemeContext';

interface Particle {
  hx: number;
  hy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

/**
 * Interactive canvas particle watermark ("READYNEST").
 * Listens to pointer movement on the window (so foreground content never blocks
 * cursor tracking) — particles scatter smoothly away from the cursor and
 * re-collect via spring physics once the cursor moves away.
 */
export function ParticleWatermark({
  text = 'READYNEST',
  className = '',
  yRatio = 0.54,
}: {
  text?: string;
  className?: string;
  yRatio?: number;
}) {
  const reduced = useReducedMotion();
  const { dark } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const darkRef = useRef(dark);
  darkRef.current = dark;

  useEffect(() => {
    if (reduced) return;
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let particles: Particle[] = [];
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let visible = true;

    const pointer = {
      x: -9999,
      y: -9999,
      active: false,
      lastMove: 0,
    };

    const buildParticles = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      // Offscreen rasterization of the watermark text
      const off = document.createElement('canvas');
      off.width = width;
      off.height = height;
      const octx = off.getContext('2d');
      if (!octx) return;

      const refSize = 100;
      octx.font = `800 ${refSize}px Onest, system-ui, -apple-system, sans-serif`;
      const measuredWidth = Math.max(1, octx.measureText(text).width);
      const maxTextWidth = width * 0.9;
      const fitSize = (maxTextWidth / measuredWidth) * refSize;
      const fontSize = Math.min(fitSize, height * 0.78, 220);

      octx.clearRect(0, 0, width, height);
      octx.font = `800 ${fontSize}px Onest, system-ui, -apple-system, sans-serif`;
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.fillStyle = '#000';
      octx.fillText(text, width / 2, height * yRatio);

      const img = octx.getImageData(0, 0, width, height).data;
      const step = width < 640 ? 2 : 3;
      const next: Particle[] = [];

      for (let py = 0; py < height; py += step) {
        for (let px = 0; px < width; px += step) {
          const a = img[(py * width + px) * 4 + 3];
          if (a > 80) {
            next.push({
              hx: px,
              hy: py,
              x: px,
              y: py,
              vx: 0,
              vy: 0,
              size: step * (0.36 + (a / 255) * 0.16),
              alpha: 0.055 + (a / 255) * 0.075,
            });
          }
        }
      }
      particles = next;
    };

    buildParticles();

    const ro = new ResizeObserver(() => {
      buildParticles();
    });
    ro.observe(container);

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0 }
    );
    io.observe(container);

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const lx = clientX - rect.left;
      const ly = clientY - rect.top;
      if (lx >= -60 && lx <= rect.width + 60 && ly >= -60 && ly <= rect.height + 60) {
        pointer.x = lx;
        pointer.y = ly;
        pointer.active = true;
        pointer.lastMove = performance.now();
      } else {
        pointer.active = false;
      }
    };

    const onMouseMove = (e: MouseEvent) => updatePointer(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onLeave = () => {
      pointer.active = false;
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    document.addEventListener('mouseleave', onLeave, { passive: true });

    const repelRadius = 115;
    const repelRadiusSq = repelRadius * repelRadius;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (!visible || document.hidden || particles.length === 0) return;

      // Gently re-collect if cursor sits still for > 2.2s
      const pointerAlive = pointer.active && now - pointer.lastMove < 2200;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const isDark = darkRef.current;
      const rgb = isDark ? '255, 255, 255' : '10, 10, 10';
      const accentRgb = isDark ? '52, 178, 149' : '79, 70, 229';

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (pointerAlive) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < repelRadiusSq && distSq > 0.01) {
            const dist = Math.sqrt(distSq);
            const force = (1 - dist / repelRadius) * 6.5;
            const nx = dx / dist;
            const ny = dy / dist;
            p.vx += nx * force;
            p.vy += ny * force;
          }
        }

        // Smooth spring back to home position
        const springK = 0.075;
        const damping = 0.84;
        p.vx = (p.vx + (p.hx - p.x) * springK) * damping;
        p.vy = (p.vy + (p.hy - p.y) * springK) * damping;
        p.x += p.vx;
        p.y += p.vy;

        const disp = Math.hypot(p.x - p.hx, p.y - p.hy);
        const scatterRatio = Math.min(1, disp / 45);
        ctx.fillStyle =
          scatterRatio > 0.15
            ? `rgba(${accentRgb}, ${(p.alpha + scatterRatio * 0.45).toFixed(3)})`
            : `rgba(${rgb}, ${p.alpha.toFixed(3)})`;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [text, reduced, yRatio]);

  if (reduced) {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none absolute inset-0 flex justify-center overflow-hidden ${className}`}
        style={{ alignItems: `${Math.round(yRatio * 100)}%` }}
      >
        <span className="font-extrabold tracking-[-0.04em] leading-none text-[clamp(2.5rem,13.5vw,13.5rem)] text-[#0a0a0a]/[0.05] dark:text-white/[0.05] whitespace-nowrap">
          {text}
        </span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-0 overflow-hidden ${className}`}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}

