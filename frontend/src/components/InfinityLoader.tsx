import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

let introPlayedThisLoad = false;

interface StoneSpec {
  id: string;
  skill: string;
  color: string;
  light: string;
  mid: string;
  dark: string;
  deep: string;
  peak: string;
  glow: string;
  ringAngleDeg: number;
  icon: ReactNode;
}

const STONES: StoneSpec[] = [
  {
    id: 'space-react',
    skill: 'React',
    color: '#38BDF8',
    light: '#7DD3FC',
    mid: '#0EA5E9',
    dark: '#0369A1',
    deep: '#082F49',
    peak: '#E0F2FE',
    glow: 'rgba(56, 189, 248, 0.85)',
    ringAngleDeg: -90,
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" fill="none" shapeRendering="geometricPrecision" aria-hidden="true">
        <circle cx="12" cy="12" r="2.2" fill="#fff" />
        <ellipse cx="12" cy="12" rx="9" ry="3.6" stroke="#fff" strokeWidth="1.7" />
        <ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)" stroke="#fff" strokeWidth="1.7" />
        <ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)" stroke="#fff" strokeWidth="1.7" />
      </svg>
    ),
  },
  {
    id: 'mind-ts',
    skill: 'TypeScript',
    color: '#FACC15',
    light: '#FEF08A',
    mid: '#EAB308',
    dark: '#A16207',
    deep: '#422006',
    peak: '#FEFCE8',
    glow: 'rgba(250, 204, 21, 0.85)',
    ringAngleDeg: -30,
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" fill="none" shapeRendering="geometricPrecision" aria-hidden="true">
        <path d="M4.5 8h7M8 8v8.5M14 10.2c.8-.7 2.2-.8 3-.2.6.4.8 1 .7 1.6M13.5 16c.9.8 2.6 1 3.6.3 1-.7 1.1-2 .1-2.6l-2.3-1c-.8-.4-.8-1.5.1-2" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'reality-java',
    skill: 'Java',
    color: '#F43F5E',
    light: '#FDA4AF',
    mid: '#E11D48',
    dark: '#9F1239',
    deep: '#4C0519',
    peak: '#FFF1F2',
    glow: 'rgba(244, 63, 94, 0.88)',
    ringAngleDeg: 150,
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" fill="none" shapeRendering="geometricPrecision" aria-hidden="true">
        <path d="M6.5 13.5h9v2.2a4.5 4.5 0 0 1-9 0v-2.2Z" stroke="#fff" strokeWidth="1.9" />
        <path d="M15.5 14h1.6a2 2 0 0 1 0 4h-1.6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M9.8 10c0-1.4 1.8-1.8 1.2-3.5M13.4 10c0-1.4 1.8-1.8 1.2-3.5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'power-python',
    skill: 'Python',
    color: '#A855F7',
    light: '#D8B4FE',
    mid: '#9333EA',
    dark: '#6B21A8',
    deep: '#3B0764',
    peak: '#FAF5FF',
    glow: 'rgba(168, 85, 247, 0.88)',
    ringAngleDeg: 30,
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" fill="none" shapeRendering="geometricPrecision" aria-hidden="true">
        <path d="M12 4c-2.6 0-3 1.2-3 2.6v1.8h3.6v.9H7.2C5.4 9.3 4 10.6 4 12.8c0 2.2 1.1 3.5 2.7 3.5h1.3v-1.9c0-1.4 1.1-2.5 2.5-2.5h3.7c1.2 0 2.2-1 2.2-2.2V6.6C16.4 5.1 15.3 4 12 4Z" stroke="#fff" strokeWidth="1.7" />
        <path d="M12 20c2.6 0 3-1.2 3-2.6v-1.8h-3.6v-.9h5.4c1.8 0 3.2-1.3 3.2-3.5 0-2.2-1.1-3.5-2.7-3.5H16v1.9c0 1.4-1.1 2.5-2.5 2.5H9.8c-1.2 0-2.2 1-2.2 2.2v3.1C7.6 18.9 8.7 20 12 20Z" stroke="#fff" strokeWidth="1.7" />
      </svg>
    ),
  },
  {
    id: 'time-cloud',
    skill: 'Cloud',
    color: '#2EE6C5',
    light: '#6FF5DA',
    mid: '#2AC4AB',
    dark: '#0D7D70',
    deep: '#043A36',
    peak: '#E4FFFA',
    glow: 'rgba(46, 230, 197, 0.88)',
    ringAngleDeg: 90,
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" fill="none" shapeRendering="geometricPrecision" aria-hidden="true">
        <path d="M7 17.5h10a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.2 8.2 3.8 3.8 0 0 0 7 17.5Z" stroke="#fff" strokeWidth="1.9" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'soul-sql',
    skill: 'SQL',
    color: '#FB923C',
    light: '#FDBA74',
    mid: '#EA580C',
    dark: '#9A3412',
    deep: '#431407',
    peak: '#FFF7ED',
    glow: 'rgba(251, 146, 60, 0.88)',
    ringAngleDeg: -150,
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" fill="none" shapeRendering="geometricPrecision" aria-hidden="true">
        <ellipse cx="12" cy="7" rx="6.5" ry="2.6" stroke="#fff" strokeWidth="1.9" />
        <path d="M5.5 7v5c0 1.4 2.9 2.6 6.5 2.6s6.5-1.2 6.5-2.6V7M5.5 12v5c0 1.4 2.9 2.6 6.5 2.6s6.5-1.2 6.5-2.6v-5" stroke="#fff" strokeWidth="1.9" />
      </svg>
    ),
  },
];

const CRYSTAL_OUTLINE =
  'polygon(38% 3%,63% 0%,79% 13%,96% 27%,91% 49%,100% 66%,77% 84%,58% 100%,33% 93%,12% 79%,0% 54%,9% 38%,5% 21%,24% 15%)';

function FacetedGem({ stone, shimmerActive }: { stone: StoneSpec; shimmerActive: boolean }) {
  const facets = [
    {
      clip: 'polygon(24% 15%,38% 3%,63% 0%,68% 24%,43% 19%)',
      bg: `linear-gradient(100deg, ${stone.light}, ${stone.light}cc 55%, ${stone.deep})`,
    },
    {
      clip: 'polygon(63% 0%,79% 13%,96% 27%,77% 47%,68% 24%)',
      bg: `linear-gradient(137deg, ${stone.mid}, ${stone.mid}cc 55%, ${stone.deep})`,
    },
    {
      clip: 'polygon(96% 27%,91% 49%,100% 66%,69% 69%,77% 47%)',
      bg: `linear-gradient(174deg, ${stone.dark}, ${stone.dark}cc 55%, ${stone.deep})`,
    },
    {
      clip: 'polygon(100% 66%,77% 84%,48% 80%,69% 69%)',
      bg: `linear-gradient(211deg, ${stone.deep}, ${stone.dark}cc 55%, ${stone.deep})`,
    },
    {
      clip: 'polygon(77% 84%,58% 100%,33% 93%,27% 66%,48% 80%)',
      bg: `linear-gradient(248deg, ${stone.dark}, ${stone.dark}cc 55%, ${stone.deep})`,
    },
    {
      clip: 'polygon(33% 93%,12% 79%,0% 54%,22% 39%,27% 66%)',
      bg: `linear-gradient(285deg, ${stone.mid}, ${stone.mid}cc 55%, ${stone.deep})`,
    },
    {
      clip: 'polygon(0% 54%,9% 38%,5% 21%,24% 15%,43% 19%,22% 39%)',
      bg: `linear-gradient(322deg, ${stone.light}, ${stone.light}cc 55%, ${stone.deep})`,
    },
    {
      clip: 'polygon(43% 19%,68% 24%,77% 47%,69% 69%,48% 80%,27% 66%,22% 39%)',
      bg: `linear-gradient(160deg, ${stone.color}, ${stone.color}cc 55%, ${stone.deep})`,
    },
    {
      clip: 'polygon(22% 39%,43% 19%,52% 41%,38% 55%)',
      bg: `linear-gradient(135deg, ${stone.peak}, ${stone.peak}cc 55%, ${stone.deep})`,
    },
    {
      clip: 'polygon(52% 41%,77% 47%,69% 69%)',
      bg: `linear-gradient(135deg, ${stone.dark}, ${stone.dark}cc 55%, ${stone.deep})`,
    },
  ];

  return (
    <div className="relative w-14 h-[74px] sm:w-16 sm:h-[84px]">
      {/* Pre-baked soft radial aura (no paint containment so it never clips into a box) */}
      <span
        aria-hidden="true"
        style={{
          background: `radial-gradient(circle, ${stone.glow} 0%, ${stone.color}55 38%, transparent 70%)`,
        }}
        className="pointer-events-none absolute -inset-6 rounded-full"
      />
      <div className="relative w-full h-full">
        {facets.map((f, idx) => (
          <i
            key={idx}
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              clipPath: f.clip,
              background: f.bg,
            }}
          />
        ))}
        {/* Etched language/skill icon centered directly inside the crystal */}
        <span className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
          <span className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/25">
            {stone.icon}
          </span>
        </span>
        {shimmerActive && (
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 20,
              clipPath: CRYSTAL_OUTLINE,
              overflow: 'hidden',
              pointerEvents: 'none',
            }}
          >
            <motion.b
              aria-hidden="true"
              initial={{ x: '-160%' }}
              animate={{ x: '260%' }}
              transition={{ repeat: Infinity, duration: 3.0, ease: 'easeInOut', repeatDelay: 0.5 }}
              className="absolute inset-y-0 left-0 w-1/2 will-change-transform"
              style={{
                backgroundImage: 'linear-gradient(115deg, transparent 20%, rgba(255,255,255,0.55) 50%, transparent 80%)',
                transform: 'skewX(-18deg)',
              }}
            />
          </span>
        )}
      </div>
    </div>
  );
}

function hasSeenIntro(): boolean {
  return introPlayedThisLoad;
}

function markIntroSeen() {
  introPlayedThisLoad = true;
}

export function InfinityLoader() {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<'ready' | 'converge' | 'charge' | 'blast' | 'done'>(() =>
    reduced || hasSeenIntro() ? 'done' : 'ready'
  );

  useEffect(() => {
    if (reduced || hasSeenIntro()) return;

    // Wait two painted frames before starting motion so initial mount & clip-path
    // layers finish compositing and the very first animated frame never stutters.
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setPhase('converge'));
    });

    const t1 = setTimeout(() => setPhase('charge'), 2280);
    const t2 = setTimeout(() => setPhase('blast'), 3730);
    const t3 = setTimeout(() => {
      markIntroSeen();
      setPhase('done');
    }, 4930);

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AnimatePresence>
      {phase !== 'done' && (
        <motion.div
          key="infinity-loader"
          initial={{ opacity: 1 }}
          animate={
            phase === 'blast'
              ? { opacity: 0, scale: 1.05 }
              : { opacity: 1, scale: 1 }
          }
          exit={{ opacity: 0, scale: 1.06 }}
          transition={{
            duration: phase === 'blast' ? 1.15 : 0.6,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="fixed inset-0 z-[200] flex items-center justify-center overflow-hidden bg-[#050508] will-change-transform select-none"
        >
          {/* Ambient cosmic nebula glow centered */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(79,70,229,0.22)_0%,rgba(52,178,149,0.12)_32%,transparent_70%)]"
          />

          {/* Dead-Center Convergence Core */}
          <motion.div
            aria-hidden="true"
            initial={{ scale: 0.45, opacity: 0.18 }}
            animate={
              phase === 'ready'
                ? { scale: 0.45, opacity: 0.18 }
                : phase === 'converge'
                  ? { scale: 0.85, opacity: 0.55 }
                  : phase === 'charge'
                    ? { scale: 1.65, opacity: 0.98 }
                    : { scale: 22, opacity: 0 }
            }
            transition={{
              duration: phase === 'blast' ? 1.05 : phase === 'charge' ? 1.35 : 1.75,
              ease: phase === 'charge' ? [0.4, 0, 0.2, 1] : [0.16, 1, 0.3, 1],
            }}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full bg-[radial-gradient(circle,#ffffff_0%,#38bdf8_28%,#a855f7_58%,transparent_78%)] blur-md will-change-transform"
          />

          {/* Multi-Ring Shockwave on Blast */}
          {phase === 'blast' && (
            <>
              <motion.div
                aria-hidden="true"
                initial={{ scale: 0.15, opacity: 0.95 }}
                animate={{ scale: 20, opacity: 0 }}
                transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border-4 border-white/85 shadow-[0_0_60px_rgba(56,189,248,0.95)] will-change-transform"
              />
              <motion.div
                aria-hidden="true"
                initial={{ scale: 0.12, opacity: 0.85 }}
                animate={{ scale: 15, opacity: 0 }}
                transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1], delay: 0.06 }}
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border-2 border-[#34B295] will-change-transform"
              />
            </>
          )}

          {/* 6 Infinity Stones anchored at exact screen center (left-1/2 top-1/2) */}
          <motion.div
            animate={
              phase === 'charge'
                ? { rotate: 180, scale: 0.78 }
                : phase === 'blast'
                  ? { rotate: 285, scale: 2.6, opacity: 0 }
                  : { rotate: 0, scale: 1 }
            }
            transition={{
              duration: phase === 'blast' ? 1.1 : 1.45,
              ease: phase === 'charge' ? [0.45, 0, 0.25, 1] : [0.16, 1, 0.3, 1],
            }}
            className="absolute left-1/2 top-1/2 will-change-transform"
          >
            {STONES.map((stone, idx) => {
              const rad = (stone.ringAngleDeg * Math.PI) / 180;
              const startX = Math.cos(rad) * 380;
              const startY = Math.sin(rad) * 320;
              const ringRadius = phase === 'charge' ? 0 : 120;
              const targetX = Math.cos(rad) * ringRadius;
              const targetY = Math.sin(rad) * ringRadius;

              return (
                <motion.div
                  key={stone.id}
                  initial={{
                    x: startX,
                    y: startY,
                    scale: 0.55,
                    opacity: 0,
                    rotate: -28 + idx * 10,
                  }}
                  animate={
                    phase === 'ready'
                      ? {
                          x: startX,
                          y: startY,
                          scale: 0.55,
                          opacity: 0,
                          rotate: -28 + idx * 10,
                        }
                      : phase === 'blast'
                        ? {
                            x: Math.cos(rad) * 460,
                            y: Math.sin(rad) * 460,
                            scale: 1.4,
                            opacity: 0,
                          }
                        : {
                            x: targetX,
                            y: targetY,
                            scale: phase === 'charge' ? 1.06 : 1,
                            opacity: 1,
                            rotate: 0,
                          }
                  }
                  transition={{
                    duration: phase === 'ready' ? 0 : phase === 'converge' ? 1.9 : phase === 'charge' ? 1.4 : 1.05,
                    delay: phase === 'converge' ? idx * 0.04 : 0,
                    ease: phase === 'charge' ? [0.45, 0, 0.25, 1] : [0.16, 1, 0.3, 1],
                  }}
                  style={{ backfaceVisibility: 'hidden', transform: 'translateZ(0)' }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 will-change-transform"
                >
                  <FacetedGem stone={stone} shimmerActive={phase === 'converge' || phase === 'charge'} />
                  <motion.span
                    animate={
                      phase === 'converge'
                        ? { opacity: 1, y: 0, scale: 1 }
                        : { opacity: 0, y: -4, scale: 0.78 }
                    }
                    transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                    style={{ color: stone.light }}
                    className="text-[10px] font-bold tracking-[0.14em] uppercase whitespace-nowrap"
                  >
                    {stone.skill}
                  </motion.span>
                </motion.div>
              );
            })}
          </motion.div>

          {/* Center ReadyNest Wordmark — squeezes and vanishes once stones are collected */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={
              phase === 'ready'
                ? { opacity: 0, scale: 0.9 }
                : phase === 'converge'
                  ? { opacity: 0.92, scaleX: 1, scaleY: 1 }
                  : { opacity: 0, scaleX: 0.25, scaleY: 0.25 }
            }
            transition={{
              duration: phase === 'ready' ? 0 : phase === 'converge' ? 0.65 : 0.55,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="pointer-events-none relative z-10 text-center will-change-transform"
          >
            <p className="text-xs sm:text-sm font-extrabold uppercase tracking-[0.28em] text-white/95">
              READY<span className="text-[#34B295]">NEST</span>
            </p>
          </motion.div>

          {/* Skip Button */}
          <button
            type="button"
            onClick={() => {
              markIntroSeen();
              setPhase('done');
            }}
            className="fixed bottom-6 right-6 z-20 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 backdrop-blur-md px-4 py-1.5 text-xs font-semibold text-white/85 transition-colors"
          >
            Skip &rarr;
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
