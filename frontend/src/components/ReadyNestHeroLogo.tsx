import { useRef, useState, type MouseEvent } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';

export function ReadyNestHeroLogo() {
  const reduced = useReducedMotion();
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
    if (reduced || !ref.current) return;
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
        reduced
          ? undefined
          : {
              rotateX,
              rotateY,
              transformPerspective: 900,
            }
      }
      whileHover={reduced ? undefined : { scale: 1.02 }}
      className="relative group rounded-[2rem] border border-[#e6e5e2] dark:border-white/15 bg-[#0a0a0a] text-white p-6 sm:p-7 flex flex-col items-center justify-center gap-4 overflow-hidden shadow-lg select-none"
    >
      {/* Dynamic cursor-following glow */}
      {!reduced && (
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

      {/* Official ReadyNest SVG Logo */}
      <motion.div
        style={reduced ? undefined : { x: innerX, y: innerY }}
        animate={reduced ? undefined : { scale: hovered ? 1.06 : 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 22 }}
        className="relative z-10 flex flex-col items-center gap-4"
      >
        <div className="rounded-2xl bg-white/95 px-6 py-4 shadow-[0_12px_36px_rgba(42,168,140,0.32)]">
          <img
            src="/readynest-logo.svg"
            alt="ReadyNest Logo"
            className="h-20 sm:h-24 w-auto object-contain"
          />
        </div>

        <div className="text-center space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8d8d8d]">
            Institutional Innovation &bull; Digital Infrastructure
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}

