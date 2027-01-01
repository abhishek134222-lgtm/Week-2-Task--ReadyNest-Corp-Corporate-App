import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import {
  Briefcase,
  Building2,
  Home,
  LayoutDashboard,
  Layers,
  LogIn,
  Mail,
  Moon,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Logo } from './Logo';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { isSoundEnabled, setSoundEnabled } from '../lib/sound';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/about', label: 'About', icon: Building2 },
  { to: '/services', label: 'Services', icon: Layers },
  { to: '/careers', label: 'Careers', icon: Briefcase },
  { to: '/contact', label: 'Contact', icon: Mail },
];

function DockLink({
  item,
  active,
  highlighted,
  mouseX,
  onHover,
  registerRef,
}: {
  item: (typeof NAV_ITEMS)[number];
  active: boolean;
  highlighted: boolean;
  mouseX: MotionValue<number>;
  onHover: () => void;
  registerRef: (el: HTMLAnchorElement | null) => void;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const reduced = useReducedMotion();

  const distance = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return val - bounds.x - bounds.width / 2;
  });

  const scaleRaw = useTransform(distance, [-135, 0, 135], [1, 1.28, 1]);
  const scale = useSpring(scaleRaw, { stiffness: 300, damping: 22 });
  const Icon = item.icon;

  return (
    <Link
      ref={(el) => {
        ref.current = el;
        registerRef(el);
      }}
      to={item.to}
      onMouseEnter={onHover}
      onFocus={onHover}
      className={`relative z-10 px-3.5 py-2 rounded-full text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
        active || highlighted
          ? 'text-slate-950 dark:text-white'
          : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
      }`}
    >
      <motion.span
        style={reduced ? undefined : { scale }}
        className="relative z-10 inline-flex items-center gap-1.5 origin-bottom"
      >
        <Icon className="w-4 h-4" />
        <span>{item.label}</span>
      </motion.span>
    </Link>
  );
}

export function MagneticAura({
  children,
  className = '',
  innerClassName = '',
  alwaysShine = false,
}: {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  alwaysShine?: boolean;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const [hovered, setHovered] = useState(false);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const pullX = useSpring(rawX, { stiffness: 280, damping: 18 });
  const pullY = useSpring(rawY, { stiffness: 280, damping: 18 });

  const spotX = useMotionValue(50);
  const spotY = useMotionValue(50);
  const springSpotX = useSpring(spotX, { stiffness: 220, damping: 20 });
  const springSpotY = useSpring(spotY, { stiffness: 220, damping: 20 });

  const blobLeft = useTransform(springSpotX, (v) => `${v}%`);
  const blobTop = useTransform(springSpotY, (v) => `${v}%`);

  const handleMove = (e: MouseEvent<HTMLSpanElement>) => {
    if (reduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    rawX.set(Math.max(-12, Math.min(12, dx * 0.3)));
    rawY.set(Math.max(-9, Math.min(9, dy * 0.3)));
    spotX.set(Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100)));
    spotY.set(Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100)));
  };

  const handleLeave = () => {
    setHovered(false);
    rawX.set(0);
    rawY.set(0);
    spotX.set(50);
    spotY.set(50);
  };

  const showShine = alwaysShine || hovered;

  return (
    <span
      ref={ref}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="relative inline-flex items-center justify-center p-2 -m-2"
    >
      <motion.span
        style={reduced ? undefined : { x: pullX, y: pullY }}
        whileHover={reduced ? undefined : { scale: 1.05 }}
        whileTap={reduced ? undefined : { scale: 0.94 }}
        transition={{ type: 'spring', stiffness: 360, damping: 20 }}
        className={`relative z-10 inline-flex items-center justify-center overflow-hidden p-[2px] ${className}`}
      >
        {/* Rotating shining conic-gradient border */}
        {!reduced && (
          <motion.span
            aria-hidden="true"
            animate={{
              rotate: 360,
              opacity: showShine ? 1 : 0.45,
            }}
            transition={{
              rotate: { repeat: Infinity, duration: hovered ? 2.0 : 3.6, ease: 'linear' },
              opacity: { duration: 0.25 },
            }}
            style={{
              background:
                'conic-gradient(from 0deg, transparent 0deg, #2aa88c 55deg, #38bdf8 110deg, #818cf8 165deg, transparent 220deg, transparent 360deg)',
            }}
            className="pointer-events-none absolute -inset-[120%]"
          />
        )}

        <span className={`relative z-10 inline-flex items-center overflow-hidden ${innerClassName}`}>
          {!reduced && (
            <motion.span
              aria-hidden="true"
              style={{ left: blobLeft, top: blobTop }}
              animate={{
                scale: hovered ? [1, 1.35, 1.15] : 0.7,
                opacity: hovered ? 0.85 : 0,
              }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-[radial-gradient(circle,_rgba(42,168,140,0.55)_0%,_rgba(79,70,229,0.45)_50%,_transparent_75%)] blur-md"
            />
          )}
          {children}
        </span>
      </motion.span>
    </span>
  );
}

function LiquidDockPill({
  pill,
  filterId,
  reduced,
  slowTravel = false,
}: {
  pill: {
    aLeft: number;
    aWidth: number;
    tLeft: number;
    tWidth: number;
    stretched: boolean;
  };
  filterId: string;
  reduced: boolean | null;
  slowTravel?: boolean;
}) {
  const bridgeLeft = Math.min(pill.aLeft, pill.tLeft);
  const bridgeRight = Math.max(pill.aLeft + pill.aWidth, pill.tLeft + pill.tWidth);
  const bridgeWidth = Math.max(0, bridgeRight - bridgeLeft);

  const activeTransition = reduced
    ? { duration: 0 }
    : { duration: slowTravel ? 1.45 : 0.65, ease: [0.22, 1, 0.36, 1] as const };
  const leadTransition = reduced
    ? { duration: 0 }
    : { duration: slowTravel ? 1.75 : 0.82, ease: [0.16, 1, 0.3, 1] as const };
  const bridgeTransition = reduced
    ? { duration: 0 }
    : { duration: slowTravel ? 1.6 : 0.72, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
      {/* SVG gooey metaball filter balanced for smooth 60/120fps rendering */}
      {!reduced && (
        <svg className="absolute w-0 h-0 overflow-hidden" aria-hidden="true">
          <defs>
            <filter id={filterId} x="-25%" y="-60%" width="150%" height="220%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="4.5" result="blur" />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
                result="goo"
              />
              <feComposite in="SourceGraphic" in2="goo" operator="atop" />
            </filter>
          </defs>
        </svg>
      )}

      {/* Fluid water droplets + smooth meniscus bridge */}
      <div
        className="absolute inset-0 will-change-transform"
        style={reduced ? undefined : { filter: `url(#${filterId})` }}
      >
        {/* Active anchor droplet */}
        <motion.span
          initial={false}
          animate={{ x: pill.aLeft, width: pill.aWidth }}
          transition={activeTransition}
          className="absolute inset-y-0 left-0 rounded-full will-change-transform bg-gradient-to-r from-[#2aa88c]/55 via-indigo-500/45 to-[#38bdf8]/50 dark:from-[#2aa88c]/65 dark:via-indigo-500/55 dark:to-sky-400/60"
        />

        {/* Stretched liquid meniscus bridge */}
        <motion.span
          initial={false}
          animate={{
            x: bridgeLeft,
            width: bridgeWidth,
            scaleY: pill.stretched ? 0.78 : 1,
            opacity: pill.stretched ? 0.9 : 0,
          }}
          transition={bridgeTransition}
          className="absolute inset-y-0 left-0 rounded-full will-change-transform bg-gradient-to-r from-indigo-500/40 via-[#2aa88c]/45 to-sky-400/45 dark:from-indigo-500/50 dark:via-[#2aa88c]/55 dark:to-sky-400/55"
        />

        {/* Trailing/leading liquid droplet reaching toward hovered link */}
        <motion.span
          initial={false}
          animate={{
            x: pill.tLeft,
            width: pill.tWidth,
            scaleY: pill.stretched ? 1.03 : 1,
          }}
          transition={leadTransition}
          className="absolute inset-y-0 left-0 rounded-full will-change-transform bg-gradient-to-r from-[#2aa88c]/60 via-indigo-500/50 to-sky-400/55 dark:from-[#2aa88c]/70 dark:via-indigo-500/60 dark:to-sky-400/65"
        />
      </div>

      {/* Crisp glossy specular glass sheen over the liquid body */}
      <motion.span
        initial={false}
        animate={{
          x: bridgeLeft,
          width: bridgeWidth,
        }}
        transition={bridgeTransition}
        className="absolute inset-y-0 left-0 overflow-hidden rounded-full will-change-transform border border-white/55 dark:border-white/25 bg-gradient-to-b from-white/40 via-white/10 to-transparent dark:from-white/18 dark:via-white/[0.03] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.75)]"
      >
        {!reduced && (
          <motion.span
            aria-hidden="true"
            animate={{ x: ['-100%', '200%'] }}
            transition={{ repeat: Infinity, duration: 3.4, ease: 'easeInOut', repeatDelay: 0.6 }}
            className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent"
          />
        )}
      </motion.span>
    </div>
  );
}

function VenomLoginButton() {
  return (
    <MagneticAura
      alwaysShine
      className="rounded-full shadow-[0_6px_22px_rgba(10,10,10,0.35)]"
      innerClassName="gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold bg-[#0a0a0a] text-white"
    >
      <LogIn className="relative z-10 w-4 h-4 text-[#2aa88c]" />
      <span className="relative z-10 tracking-[-0.01em]">Login</span>
    </MagneticAura>
  );
}

// Persist Dynamic Island open state and dock pill geometry across page remounts
// so clicking a dock link keeps the island open and lets the liquid pill travel smoothly.
let persistedIslandOpenUntil = 0;

interface DockPillGeometry {
  aLeft: number;
  aWidth: number;
  tLeft: number;
  tWidth: number;
  stretched: boolean;
}

let persistedDesktopPill: DockPillGeometry | null = null;
let persistedMobilePill: DockPillGeometry | null = null;
let persistedPathname: string | null = null;

export function NavbarDock() {
  const { pathname } = useLocation();
  const { user, dashboardPath, serverStatus } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const reduced = useReducedMotion();
  const mouseX = useMotionValue(Infinity);
  const navRef = useRef<HTMLElement>(null);
  const lensPctRaw = useMotionValue(50);
  const lensPct = useSpring(lensPctRaw, { stiffness: 200, damping: 26 });
  const lensGlowBg = useTransform(
    lensPct,
    (p) =>
      `radial-gradient(ellipse 140px 56px at ${p}% 32%, rgba(255,255,255,0.52) 0%, rgba(56,189,248,0.16) 42%, transparent 75%)`
  );
  const [lensActive, setLensActive] = useState(false);
  const [islandOpen, setIslandOpen] = useState<boolean>(
    () => Date.now() < persistedIslandOpenUntil
  );
  const [islandPulse, setIslandPulse] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Stretching capsule pill state for the bottom dock (desktop & mobile)
  const [hoveredPath, setHoveredPath] = useState<string | null>(null);
  const [slowTravel, setSlowTravel] = useState<boolean>(
    () => persistedPathname !== null && persistedPathname !== pathname
  );
  const desktopContainerRef = useRef<HTMLDivElement>(null);
  const desktopItemRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const mobileContainerRef = useRef<HTMLDivElement>(null);
  const mobileItemRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [desktopPill, setDesktopPill] = useState<DockPillGeometry | null>(
    () => persistedDesktopPill
  );
  const [mobilePill, setMobilePill] = useState<DockPillGeometry | null>(
    () => persistedMobilePill
  );

  const updateStretchPill = (
    container: HTMLDivElement | null,
    refs: Record<string, HTMLAnchorElement | null>,
    setter: (v: DockPillGeometry | null) => void,
    persist: (v: DockPillGeometry | null) => void,
    hover: string | null
  ) => {
    if (!container) return;
    const activeEl = refs[pathname];
    const targetEl = hover ? refs[hover] : activeEl;
    if (!activeEl && !targetEl) {
      return;
    }
    const cRect = container.getBoundingClientRect();
    const aEl = activeEl ?? targetEl!;
    const tEl = targetEl ?? activeEl!;
    const aRect = aEl.getBoundingClientRect();
    const tRect = tEl.getBoundingClientRect();
    const next: DockPillGeometry = {
      aLeft: aRect.left - cRect.left,
      aWidth: aRect.width,
      tLeft: tRect.left - cRect.left,
      tWidth: tRect.width,
      stretched: Boolean(hover && activeEl && hover !== pathname),
    };
    persist(next);
    setter(next);
  };

  useEffect(() => {
    const navigated = persistedPathname !== null && persistedPathname !== pathname;
    persistedPathname = pathname;
    let travelTimer: ReturnType<typeof setTimeout> | null = null;
    if (navigated) {
      setSlowTravel(true);
      travelTimer = setTimeout(() => setSlowTravel(false), 1850);
    }

    // Schedule on next frame so initial render holds the previous stretched pill
    // and then smoothly contracts/travels to the newly active route.
    let rafId = requestAnimationFrame(() => {
      updateStretchPill(
        desktopContainerRef.current,
        desktopItemRefs.current,
        setDesktopPill,
        (v) => {
          persistedDesktopPill = v;
        },
        hoveredPath
      );
      updateStretchPill(
        mobileContainerRef.current,
        mobileItemRefs.current,
        setMobilePill,
        (v) => {
          persistedMobilePill = v;
        },
        hoveredPath
      );
    });
    const onResize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        updateStretchPill(
          desktopContainerRef.current,
          desktopItemRefs.current,
          setDesktopPill,
          (v) => {
            persistedDesktopPill = v;
          },
          hoveredPath
        );
        updateStretchPill(
          mobileContainerRef.current,
          mobileItemRefs.current,
          setMobilePill,
          (v) => {
            persistedMobilePill = v;
          },
          hoveredPath
        );
      });
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(rafId);
      if (travelTimer) clearTimeout(travelTimer);
      window.removeEventListener('resize', onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, hoveredPath]);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openIsland = () => {
    clearCloseTimer();
    persistedIslandOpenUntil = Date.now() + 3500;
    setIslandOpen(true);
  };

  const scheduleClose = (delayMs = 3500) => {
    clearCloseTimer();
    persistedIslandOpenUntil = Date.now() + delayMs;
    closeTimerRef.current = setTimeout(() => {
      if (Date.now() >= persistedIslandOpenUntil - 50) {
        setIslandOpen(false);
      }
      closeTimerRef.current = null;
    }, delayMs);
  };

  useEffect(() => {
    const remaining = persistedIslandOpenUntil - Date.now();
    if (remaining > 0) {
      setIslandOpen(true);
      closeTimerRef.current = setTimeout(() => {
        if (Date.now() >= persistedIslandOpenUntil - 50) {
          setIslandOpen(false);
        }
        closeTimerRef.current = null;
      }, remaining);
    }
    const onAbsorb = () => {
      setIslandPulse(true);
      setTimeout(() => setIslandPulse(false), 1500);
    };
    window.addEventListener('rnc-island-absorb', onAbsorb);
    return () => {
      clearCloseTimer();
      window.removeEventListener('rnc-island-absorb', onAbsorb);
    };
  }, []);

  return (
    <>
      <header className="sticky top-3 z-40 w-full px-3 flex justify-center pointer-events-none">
        <motion.div
          layout={!reduced}
          animate={
            reduced
              ? undefined
              : {
                  scale: islandPulse ? 1.07 : 1,
                }
          }
          onMouseEnter={openIsland}
          onMouseMove={openIsland}
          onMouseLeave={() => scheduleClose(3500)}
          onFocus={openIsland}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              scheduleClose(3500);
            }
          }}
          transition={
            reduced
              ? { duration: 0.1 }
              : { type: 'spring', stiffness: 190, damping: 26, mass: 0.9 }
          }
          className={`pointer-events-auto relative overflow-hidden rounded-full h-13 flex items-center max-w-[calc(100vw-1.5rem)] border border-white/15 bg-[#0a0a0a]/90 backdrop-blur-2xl backdrop-saturate-180 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.22),0_14px_38px_rgba(0,0,0,0.42)] transition-[padding,gap] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            islandOpen ? 'px-2.5 sm:px-3.5 gap-5 sm:gap-8' : 'px-2.5 gap-2.5'
          }`}
        >
          {/* Subtle top specular reflection */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-0 h-[45%] rounded-full bg-gradient-to-b from-white/[0.16] to-transparent"
          />

          {/* Suction glow ripple when a section capsule merges into the Dynamic Island */}
          <AnimatePresence>
            {islandPulse && !reduced && (
              <motion.span
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: [0, 0.9, 0], scale: [0.7, 1.15, 1.35] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(42,168,140,0.45)_0%,rgba(79,70,229,0.35)_55%,transparent_80%)]"
              />
            )}
          </AnimatePresence>

          <Link
            to="/"
            onClick={() => {
              if (islandOpen) {
                scheduleClose(3500);
              } else {
                openIsland();
                scheduleClose(3500);
              }
            }}
            className="relative z-10 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 rounded-full"
          >
            <MagneticAura
              alwaysShine
              className="rounded-full"
              innerClassName="rounded-full px-2.5 py-0.5 bg-[#0a0a0a]"
            >
              <Logo className="relative z-10 [&_span]:text-white [&_span_span]:text-[#2aa88c]" />
            </MagneticAura>
          </Link>

          {/* Subtle glowing dot smoothly fading when island opens */}
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{
              opacity: islandOpen ? 0 : 1,
              scale: islandOpen ? 0.2 : 1,
              width: islandOpen ? 0 : 8,
            }}
            transition={{ duration: reduced ? 0.08 : 0.35, ease: [0.22, 1, 0.36, 1] }}
            className={`relative z-10 h-2 shrink-0 rounded-full bg-[#2aa88c] shadow-[0_0_8px_rgba(42,168,140,0.9)] ${
              islandOpen ? 'pointer-events-none -ml-2' : 'mr-1 animate-pulse'
            }`}
          />

          <AnimatePresence initial={false}>
            {islandOpen && (
              <motion.div
                key="island-actions"
                initial={reduced ? { opacity: 0 } : { opacity: 0, width: 0, x: -10, scale: 0.94 }}
                animate={reduced ? { opacity: 1 } : { opacity: 1, width: 'auto', x: 0, scale: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, width: 0, x: -10, scale: 0.94 }}
                transition={
                  reduced
                    ? { duration: 0.1 }
                    : {
                        width: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
                        opacity: { duration: 0.38, ease: [0.22, 1, 0.36, 1] },
                        x: { duration: 0.48, ease: [0.22, 1, 0.36, 1] },
                        scale: { duration: 0.48, ease: [0.22, 1, 0.36, 1] },
                      }
                }
                className="relative z-10 flex items-center gap-1.5 sm:gap-2 overflow-hidden whitespace-nowrap"
              >
                {serverStatus === 'waking' && (
                  <span
                    title="Connecting to backend server in background"
                    className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium bg-amber-950/70 text-amber-300 border border-amber-500/30"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                    Waking server
                  </span>
                )}

                <button
                  type="button"
                  data-no-click-sound="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    const next = !soundOn;
                    setSoundOn(next);
                    setSoundEnabled(next);
                  }}
                  aria-label={soundOn ? 'Mute click sounds' : 'Enable click sounds'}
                  aria-pressed={soundOn}
                  title={soundOn ? 'Sound On' : 'Sound Off'}
                  className="shrink-0 cursor-pointer p-2 rounded-full border border-white/15 bg-white/10 text-slate-200 hover:bg-white/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                >
                  {soundOn ? <Volume2 className="w-4 h-4 text-[#2aa88c]" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
                </button>

                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
                  className="shrink-0 cursor-pointer p-2 rounded-full border border-white/15 bg-white/10 text-slate-200 hover:bg-white/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                >
                  {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>

                {user ? (
                  <>
                    <Link
                      to="/app/worksphere"
                      className="inline-block rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                    >
                      <MagneticAura
                        alwaysShine
                        className="rounded-full shadow-[0_6px_22px_rgba(0,0,0,0.45)]"
                        innerClassName="gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold bg-[#141414] text-white"
                      >
                        <Layers className="relative z-10 w-4 h-4 text-[#38bdf8]" />
                        <span className="relative z-10 tracking-[-0.01em]">WorkSphere</span>
                      </MagneticAura>
                    </Link>
                    <Link
                      to={dashboardPath()}
                      className="inline-block rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                    >
                      <MagneticAura
                        alwaysShine
                        className="rounded-full shadow-[0_6px_22px_rgba(0,0,0,0.45)]"
                        innerClassName="gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold bg-[#141414] text-white"
                      >
                        <LayoutDashboard className="relative z-10 w-4 h-4 text-[#2aa88c]" />
                        <span className="relative z-10 tracking-[-0.01em]">Dashboard</span>
                      </MagneticAura>
                    </Link>
                  </>
                ) : (
                  <Link
                    to="/login"
                    className="inline-block rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                  >
                    <VenomLoginButton />
                  </Link>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </header>

      {/* Unified Floating Bottom Convex-Lens Dock Capsule (Desktop & Mobile) */}
      <div className="fixed bottom-3 sm:bottom-5 inset-x-3 z-40 flex justify-center pointer-events-none">
        <nav
          ref={navRef}
          aria-label="Main navigation"
          onMouseEnter={() => setLensActive(true)}
          onMouseMove={(e) => {
            mouseX.set(e.clientX);
            if (!reduced && navRef.current) {
              const rect = navRef.current.getBoundingClientRect();
              const pct = Math.min(100, Math.max(0, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100));
              lensPctRaw.set(pct);
            }
          }}
          onMouseLeave={() => {
            mouseX.set(Infinity);
            setLensActive(false);
            lensPctRaw.set(50);
          }}
          className="pointer-events-auto relative overflow-hidden flex items-center justify-between md:justify-center gap-0.5 md:gap-1 w-full max-w-md md:w-auto md:max-w-none rounded-full px-1.5 md:px-2.5 py-2 border border-white/80 dark:border-white/25 bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,255,255,0.82)_0%,rgba(255,255,255,0.42)_55%,rgba(226,232,240,0.52)_100%)] dark:bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,255,255,0.26)_0%,rgba(255,255,255,0.08)_55%,rgba(10,10,15,0.48)_100%)] backdrop-blur-2xl backdrop-saturate-200 shadow-[inset_0_2px_3px_rgba(255,255,255,0.95),inset_0_-3px_6px_rgba(15,23,42,0.12),0_14px_36px_rgba(0,0,0,0.18)] dark:shadow-[inset_0_2px_3px_rgba(255,255,255,0.34),inset_0_-3px_8px_rgba(0,0,0,0.55),0_16px_40px_rgba(0,0,0,0.55)]"
        >
          {/* Convex glass upper dome & lower caustic rim */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 top-0.5 h-[44%] rounded-full bg-gradient-to-b from-white/75 via-white/25 to-transparent dark:from-white/25 dark:via-white/5 dark:to-transparent"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-5 bottom-0.5 h-[22%] rounded-full bg-gradient-to-t from-white/45 to-transparent dark:from-[#38bdf8]/15 dark:to-transparent"
          />

          {/* Cursor-following convex optical refraction spot */}
          {!reduced && (
            <motion.span
              aria-hidden="true"
              style={{ background: lensGlowBg }}
              animate={{ opacity: lensActive ? 1 : 0.35 }}
              transition={{ duration: 0.3 }}
              className="pointer-events-none absolute inset-0 rounded-full"
            />
          )}
          {/* Desktop dock links with magnification & stretching pill */}
          <div
            ref={desktopContainerRef}
            onMouseLeave={() => setHoveredPath(null)}
            className="hidden md:flex relative items-center gap-1"
          >
            {desktopPill && (
              <LiquidDockPill
                pill={desktopPill}
                filterId="dock-liquid-desktop"
                reduced={reduced}
                slowTravel={slowTravel}
              />
            )}
            {NAV_ITEMS.map((item) => (
              <DockLink
                key={item.to}
                item={item}
                active={pathname === item.to}
                highlighted={hoveredPath === item.to}
                mouseX={mouseX}
                onHover={() => setHoveredPath(item.to)}
                registerRef={(el) => {
                  desktopItemRefs.current[item.to] = el;
                }}
              />
            ))}
          </div>

          {/* Mobile compact dock links with stretching pill */}
          <div
            ref={mobileContainerRef}
            onMouseLeave={() => setHoveredPath(null)}
            className="flex md:hidden relative items-center justify-between w-full gap-0.5"
          >
            {mobilePill && (
              <LiquidDockPill
                pill={mobilePill}
                filterId="dock-liquid-mobile"
                reduced={reduced}
                slowTravel={slowTravel}
              />
            )}
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.to;
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  ref={(el) => {
                    mobileItemRefs.current[item.to] = el;
                  }}
                  to={item.to}
                  onMouseEnter={() => setHoveredPath(item.to)}
                  onFocus={() => setHoveredPath(item.to)}
                  onTouchStart={() => setHoveredPath(item.to)}
                  onTouchEnd={() => setHoveredPath(null)}
                  className={`relative z-10 flex-1 min-w-0 flex flex-col items-center justify-center rounded-full py-1.5 px-1 text-[10px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    active || hoveredPath === item.to
                      ? 'text-slate-950 dark:text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <motion.span
                    whileTap={reduced ? undefined : { scale: 0.88 }}
                    className="relative z-10 flex flex-col items-center gap-0.5"
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate leading-none">{item.label}</span>
                  </motion.span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </>
  );
}

