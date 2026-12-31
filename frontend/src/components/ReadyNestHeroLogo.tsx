import { useRef, useState, type MouseEvent } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { useIsTouch } from './motion/MotionPrimitives';

export function ReadyNestHeroLogo() {
  const reduced = useReducedMotion();
  const isTouch = useIsTouch();
  const ref = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const springX = useSpring(mouseX, { stiffness: 220, damping: 24 });
  const springY = useSpring(mouseY, { stiffness: 220, damping: 24 });

  const rotateX = useTransform(springY, [0, 1], [10, -10]);
  const rotateY = useTransform(springX, [0, 1], [-10, 10]);
  const innerX = useTransform(springX, [0, 1], [-8, 8]);
  const innerY = useTransform(springY, [0, 1], [-8, 8]);

  const spotX = useTransform(springX, [0, 1], ['0%', '100%']);
  const spotY = useTransform(springY, [0, 1], ['0%', '100%']);

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    if (reduced || isTouch || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    mouseX.set(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)));
    mouseY.set(Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)));
  };

  const handleLeave = () => {
    setHovered(false);
    mouseX.set(0.5);
    mouseY.set(0.5);
  };

  return (
    <motion.div
      ref={ref}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={
        reduced || isTouch
          ? undefined
          : {
              rotateX,
              rotateY,
              transformPerspective: 900,
            }
      }
      whileHover={reduced || isTouch ? undefined : { scale: 1.02 }}
      className="relative group rounded-[2rem] border border-[#e6e5e2] dark:border-white/15 bg-[#0a0a0a] text-white p-6 sm:p-7 flex flex-col items-center justify-center gap-4 overflow-hidden shadow-lg select-none"
    >
      {/* Dynamic cursor-following glow */}
      {!reduced && !isTouch && (
        <motion.div
          aria-hidden="true"
          style={{
            left: spotX,
            top: spotY,
            opacity: hovered ? 0.55 : 0.18,
          }}
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full bg-[radial-gradient(circle,_rgba(42,168,140,0.55)_0%,_rgba(79,70,229,0.35)_45%,_transparent_75%)] blur-2xl transition-opacity duration-300"
        />
      )}

      {/* Subtle rotating orbital ring */}
      <motion.div
        aria-hidden="true"
        animate={
          reduced
            ? undefined
            : {
                rotate: 360,
                scale: hovered ? 1.08 : 1,
              }
        }
        transition={
          reduced
            ? undefined
            : {
                rotate: { repeat: Infinity, duration: hovered ? 8 : 22, ease: 'linear' },
                scale: { type: 'spring', stiffness: 260, damping: 20 },
              }
        }
        className="pointer-events-none absolute w-52 h-52 rounded-full border border-dashed border-white/15"
      />

      {/* Custom ReadyNest SVG Emblem */}
      <motion.div
        style={reduced || isTouch ? undefined : { x: innerX, y: innerY }}
        animate={reduced ? undefined : { scale: hovered ? 1.06 : 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 22 }}
        className="relative z-10 flex flex-col items-center gap-4"
      >
        <svg
          width="112"
          height="112"
          viewBox="0 0 120 120"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-label="ReadyNest emblem"
          className="w-24 h-24 sm:w-28 sm:h-28 drop-shadow-[0_10px_28px_rgba(42,168,140,0.35)]"
        >
          <defs>
            <linearGradient id="rn-hero-grad" x1="12" y1="12" x2="108" y2="108" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2AA88C" />
              <stop offset="55%" stopColor="#4F46E5" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>
          {/* Outer rounded shield */}
          <rect
            x="10"
            y="10"
            width="100"
            height="100"
            rx="28"
            fill="#111827"
            stroke="url(#rn-hero-grad)"
            strokeWidth="3"
          />
          {/* Architectural roof / nest arch */}
          <path
            d="M32 58L60 34L88 58"
            stroke="url(#rn-hero-grad)"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Inner nest & portal */}
          <path
            d="M40 55V80C40 83.3137 42.6863 86 46 86H74C77.3137 86 80 83.3137 80 80V55"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Center glowing core */}
          <circle cx="60" cy="66" r="8" fill="#2AA88C" />
          <circle cx="60" cy="46" r="3.5" fill="#38BDF8" />
        </svg>

        <div className="text-center space-y-1">
          <p className="text-xl sm:text-2xl font-extrabold tracking-[0.18em] uppercase">
            READY<span className="text-[#2aa88c]">NEST</span>
          </p>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8d8d8d]">
            Apps &bull; Jobs &bull; Internships &bull; Commerce
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}

