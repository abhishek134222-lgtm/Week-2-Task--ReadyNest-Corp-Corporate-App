import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  Building2,
  ExternalLink,
  Globe,
  MapPin,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { COMPANY } from '../config/company';

const REST_LANYARD_LENGTH = 72; // px from top anchor to clasp ring at rest
const MAX_STRETCH_RADIUS = 145; // maximum elastic stretch distance (px)

/** Smooth asymptotic rubber-band clamp so stretching resists naturally up to a fixed extent */
function clampStretch(dx: number, dy: number): { x: number; y: number } {
  const minY = -REST_LANYARD_LENGTH + 26;
  const clampedY = Math.max(minY, dy);
  const dist = Math.hypot(dx, clampedY);
  if (dist < 0.001) return { x: 0, y: 0 };
  const softDist = MAX_STRETCH_RADIUS * Math.tanh(dist / MAX_STRETCH_RADIUS);
  const scale = softDist / dist;
  return {
    x: dx * scale,
    y: Math.max(minY, clampedY * scale),
  };
}

/**
 * Elastic, gravity-reactive, 3D-flippable hanging ID card.
 * - Thread/lanyard is drawn as a continuous SVG Bezier curve from the top anchor
 *   directly to the clasp ring with lagged control points for silky curve motion.
 * - Stretch is smoothly bounded to a specific extent with rubber-band resistance.
 * - 3D-flips between Founder Front and Company Overview/Mission/Vision Back
 *   on single click or automatically every ~5.5 seconds.
 */
export function FounderIdCard() {
  const reduced = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = useState(false);

  const phys = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    smoothX: 0,
    smoothY: 0,
    ctrlX: 0,
    ctrlY: REST_LANYARD_LENGTH * 0.5,
    cardAngle: 0,
    tiltX: 0,
    tiltY: 0,
    targetTiltX: 0,
    targetTiltY: 0,
    sheenX: 50,
    sheenY: 30,
    dragging: false,
    movedDist: 0,
    startClientX: 0,
    startClientY: 0,
    startX: 0,
    startY: 0,
    lastScrollY: typeof window !== 'undefined' ? window.scrollY : 0,
  });

  const [view, setView] = useState({
    x: 0,
    y: 0,
    ctrlX: 0,
    ctrlY: REST_LANYARD_LENGTH * 0.5,
    cardAngle: 0,
    tiltX: 0,
    tiltY: 0,
    sheenX: 50,
    sheenY: 30,
    dragging: false,
  });

  // Auto-flip every 5.5 seconds (resets on manual click)
  useEffect(() => {
    const id = setInterval(() => {
      if (!phys.current.dragging) {
        setFlipped((f) => !f);
      }
    }, 5500);
    return () => clearInterval(id);
  }, [flipped]);

  useEffect(() => {
    if (reduced) return;

    let rafId = 0;
    let lastTime = performance.now();

    const onScroll = () => {
      const p = phys.current;
      const dy = window.scrollY - p.lastScrollY;
      p.lastScrollY = window.scrollY;
      if (!p.dragging) {
        p.vx += Math.max(-140, Math.min(140, dy * 0.85));
        p.vy += Math.max(-80, Math.min(80, dy * 0.4));
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const step = (now: number) => {
      const dt = Math.min(0.022, (now - lastTime) / 1000);
      lastTime = now;
      const p = phys.current;

      if (!p.dragging) {
        // Silky, damped elastic + gravity restoring force
        const stiffnessX = 15;
        const stiffnessY = 20;
        const damping = 2.7;

        const ax = -stiffnessX * p.x - damping * p.vx;
        const ay = -stiffnessY * p.y - damping * p.vy;

        p.vx += ax * dt;
        p.vy += ay * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Subtle ambient air sway near rest
        if (Math.hypot(p.x, p.y) < 2 && Math.hypot(p.vx, p.vy) < 5) {
          p.x += Math.sin(now * 0.0011) * 0.04;
        }
      }

      // Smoothly follow target position so dragging & spring release never jitter
      const followRate = p.dragging ? 0.28 : 0.35;
      p.smoothX += (p.x - p.smoothX) * followRate;
      p.smoothY += (p.y - p.smoothY) * followRate;

      // Lagged Bezier control point gives the thread natural flexibility & inertia
      const targetCtrlX = p.smoothX * 0.38 - Math.max(-24, Math.min(24, p.vx * 0.04));
      const targetCtrlY = (REST_LANYARD_LENGTH + p.smoothY) * 0.52;
      p.ctrlX += (targetCtrlX - p.ctrlX) * 0.16;
      p.ctrlY += (targetCtrlY - p.ctrlY) * 0.16;

      // Smoothly interpolate card tilt and pendulum rotation
      const targetAngle =
        -(Math.atan2(p.smoothX, Math.max(24, REST_LANYARD_LENGTH + p.smoothY)) * 180) / Math.PI * 0.78 +
        Math.max(-14, Math.min(14, -p.vx * 0.015));

      p.cardAngle += (targetAngle - p.cardAngle) * 0.12;
      p.tiltX += (p.targetTiltX - p.tiltX) * 0.12;
      p.tiltY += (p.targetTiltY - p.tiltY) * 0.12;

      setView({
        x: p.smoothX,
        y: p.smoothY,
        ctrlX: p.ctrlX,
        ctrlY: p.ctrlY,
        cardAngle: p.cardAngle,
        tiltX: p.tiltX,
        tiltY: p.tiltY,
        sheenX: p.sheenX,
        sheenY: p.sheenY,
        dragging: p.dragging,
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, [reduced]);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('a')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = phys.current;
    p.dragging = true;
    p.movedDist = 0;
    p.startClientX = e.clientX;
    p.startClientY = e.clientY;
    p.startX = p.x;
    p.startY = p.y;
    p.vx = 0;
    p.vy = 0;
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const p = phys.current;
    if (cardRef.current) {
      const rect = cardRef.current.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
      const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
      p.sheenX = Math.max(0, Math.min(100, nx * 100));
      p.sheenY = Math.max(0, Math.min(100, ny * 100));
      p.targetTiltY = (nx - 0.5) * 12;
      p.targetTiltX = (0.5 - ny) * 10;
    }

    if (p.dragging && !reduced) {
      const dx = e.clientX - p.startClientX;
      const dy = e.clientY - p.startClientY;
      p.movedDist = Math.hypot(dx, dy);
      const bounded = clampStretch(p.startX + dx, p.startY + dy);
      p.vx = (bounded.x - p.x) * 12;
      p.vy = (bounded.y - p.y) * 12;
      p.x = bounded.x;
      p.y = bounded.y;
    }
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const p = phys.current;
    if (!p.dragging) return;
    p.dragging = false;
    if (p.movedDist < 6 && !(e.target as HTMLElement).closest('a')) {
      setFlipped((f) => !f);
    }
  };

  const handlePointerLeave = () => {
    const p = phys.current;
    p.targetTiltX = 0;
    p.targetTiltY = 0;
    p.sheenX = 50;
    p.sheenY = 30;
  };

  // Clasp target coordinates relative to top-center anchor (0, 0)
  const claspX = reduced ? 0 : view.x;
  const claspY = reduced ? REST_LANYARD_LENGTH : REST_LANYARD_LENGTH + view.y;
  const ctrlX = reduced ? 0 : view.ctrlX;
  const ctrlY = reduced ? REST_LANYARD_LENGTH * 0.5 : view.ctrlY;

  return (
    <div className="relative flex flex-col items-center select-none z-20 w-full max-w-[340px] mx-auto">
      {/* Top rail anchor */}
      <div
        aria-hidden="true"
        className="relative z-30 w-12 h-2.5 rounded-b-lg bg-gradient-to-b from-slate-400 to-slate-700 border-x border-b border-white/25 shadow-md flex items-center justify-center"
      >
        <span className="w-2 h-1 rounded-full bg-slate-200/80" />
      </div>

      {/* Continuous SVG thread/lanyard tied from top anchor (0,0) to clasp (claspX, claspY) */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 overflow-visible z-10"
        width="2"
        height="2"
        viewBox="0 0 2 2"
      >
        <defs>
          <linearGradient id="rn-lanyard-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="50%" stopColor="#222D4F" />
            <stop offset="100%" stopColor="#34B295" />
          </linearGradient>
        </defs>
        {/* Soft shadow thread */}
        <path
          d={`M 1 0 Q ${1 + ctrlX} ${ctrlY} ${1 + claspX} ${claspY + 6}`}
          fill="none"
          stroke="rgba(0,0,0,0.22)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        {/* Woven lanyard ribbon */}
        <path
          d={`M 1 0 Q ${1 + ctrlX} ${ctrlY} ${1 + claspX} ${claspY + 6}`}
          fill="none"
          stroke="url(#rn-lanyard-grad)"
          strokeWidth="7"
          strokeLinecap="round"
        />
        {/* Center teal stitch line */}
        <path
          d={`M 1 0 Q ${1 + ctrlX} ${ctrlY} ${1 + claspX} ${claspY + 6}`}
          fill="none"
          stroke="rgba(52,178,149,0.55)"
          strokeWidth="1.2"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
      </svg>

      {/* Spacer for rest lanyard height */}
      <div style={{ height: `${REST_LANYARD_LENGTH - 10}px` }} aria-hidden="true" />

      {/* Movable & stretchable 3D-flippable ID card */}
      <div
        ref={cardRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        style={{
          transformOrigin: '50% 0%',
          transform: reduced
            ? undefined
            : `translate3d(${view.x.toFixed(1)}px, ${view.y.toFixed(1)}px, 0) perspective(1100px) rotateZ(${view.cardAngle.toFixed(2)}deg) rotateX(${view.tiltX.toFixed(2)}deg) rotateY(${view.tiltY.toFixed(2)}deg)`,
        }}
        className={`relative w-full max-w-[320px] will-change-transform touch-none z-20 ${
          view.dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {/* Brushed Metal Clasp */}
        <div aria-hidden="true" className="relative flex flex-col items-center z-30">
          <div className="w-7 h-3 rounded-t-md bg-gradient-to-b from-slate-200 via-slate-400 to-slate-500 border border-slate-600/40 shadow-sm" />
          <div className="w-3.5 h-4 -mt-0.5 rounded-b-full border-[2.5px] border-slate-300 shadow-sm" />
        </div>

        {/* 3D Flip Container */}
        <div
          style={{
            transformStyle: 'preserve-3d',
            transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
            transition: reduced
              ? 'none'
              : 'transform 0.95s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="relative -mt-1.5 w-full min-h-[415px]"
        >
          {/* FRONT: Founder Portrait & Credentials */}
          <div
            style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
            className="relative w-full h-full rounded-[1.75rem] border border-[#e6e5e2] dark:border-white/20 bg-[#0a0a0a] text-white shadow-[0_24px_48px_rgba(0,0,0,0.34)] overflow-hidden"
          >
            <div aria-hidden="true" className="flex justify-center pt-3">
              <div className="w-12 h-2.5 rounded-full bg-slate-900 border border-white/20 shadow-inner" />
            </div>

            {!reduced && (
              <div
                aria-hidden="true"
                style={{
                  background: `radial-gradient(circle at ${view.sheenX}% ${view.sheenY}%, rgba(255,255,255,0.22) 0%, rgba(52,178,149,0.08) 35%, transparent 65%)`,
                }}
                className="pointer-events-none absolute inset-0 z-20"
              />
            )}

            <div className="relative z-10 p-5 pt-3 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center rounded-full bg-white/95 px-2.5 py-0.5 shadow-sm">
                  <img
                    src="/readynest-logo.svg"
                    alt="ReadyNest Logo"
                    className="h-4 w-auto object-contain"
                  />
                </span>
                <span className="text-[10px] font-mono font-semibold tracking-[0.14em] text-[#34B295] bg-[#34B295]/15 border border-[#34B295]/30 rounded-full px-2.5 py-0.5">
                  {COMPANY.founder.idCode}
                </span>
              </div>

              <div className="relative mx-auto w-32 h-36 rounded-2xl overflow-hidden border-2 border-white/15 bg-white shadow-inner">
                <img
                  src={COMPANY.founder.photo}
                  alt={COMPANY.founder.name}
                  draggable={false}
                  className="w-full h-full object-cover object-top"
                />
                <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-[#0a0a0a]/80 backdrop-blur-md px-2 py-0.5 text-[9px] font-semibold text-[#34B295] border border-white/15">
                  <ShieldCheck className="w-2.5 h-2.5" />
                  VERIFIED
                </span>
              </div>

              <div className="text-center space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#34B295]">
                  {COMPANY.founder.title}
                </p>
                <h3 className="text-lg font-bold tracking-[-0.02em] text-white">
                  {COMPANY.founder.name}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed pt-0.5">
                  {COMPANY.founder.bio}
                </p>
              </div>

              <div className="pt-2.5 border-t border-white/10 space-y-2">
                <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#8d8d8d]">
                  <MapPin className="w-3 h-3 text-[#34B295]" />
                  <span>Zirakpur, Punjab &bull; Est. {COMPANY.established}</span>
                </p>
                <div className="flex items-center justify-center gap-2 text-[11px] font-semibold">
                  <a
                    href={COMPANY.founder.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 px-3 py-1 text-white transition-colors"
                  >
                    <Globe className="w-3 h-3 text-[#34B295]" />
                    <span>Website</span>
                  </a>
                  <a
                    href={COMPANY.founder.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-[#34B295]/20 hover:bg-[#34B295]/30 border border-[#34B295]/40 px-3 py-1 text-[#7ef0d6] transition-colors"
                  >
                    <span>LinkedIn</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* BACK: Company Overview, Mission & Vision */}
          <div
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
            }}
            className="absolute inset-0 w-full h-full rounded-[1.75rem] border border-[#e6e5e2] dark:border-white/20 bg-[#0a0a0a] text-white shadow-[0_24px_48px_rgba(0,0,0,0.34)] overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div aria-hidden="true" className="flex justify-center pt-3">
                <div className="w-12 h-2.5 rounded-full bg-slate-900 border border-white/20 shadow-inner" />
              </div>

              <div className="p-5 pt-3 space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[-0.01em] text-white">
                    <Building2 className="w-3.5 h-3.5 text-[#34B295]" />
                    <span>Company Overview</span>
                  </span>
                  <span className="text-[10px] font-mono text-[#8d8d8d]">BACK</span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {COMPANY.about.overview}
                </p>

                <div className="space-y-1 pt-0.5">
                  <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#34B295]">
                    <Target className="w-3 h-3" />
                    <span>Our Mission</span>
                  </p>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {COMPANY.about.mission}
                  </p>
                </div>

                <div className="space-y-1 pt-0.5">
                  <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-indigo-300">
                    <Sparkles className="w-3 h-3" />
                    <span>Our Vision</span>
                  </p>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {COMPANY.about.vision}
                  </p>
                </div>
              </div>
            </div>

            <div className="px-5 py-2.5 border-t border-white/10 bg-white/[0.03] flex items-center justify-between text-[10px] text-[#8d8d8d]">
              <span>{COMPANY.name}</span>
              <span className="inline-flex items-center gap-1 text-[#34B295] font-semibold">
                <RotateCw className="w-3 h-3" />
                Click to flip
              </span>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-3 text-[10px] font-medium tracking-[0.12em] uppercase text-[#8d8d8d] text-center">
        Drag &amp; stretch anywhere &bull; Click card to flip
      </p>
    </div>
  );
}
