import {
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { Check, ChevronDown, Copy, Heart, Loader2, X } from 'lucide-react';

export function useIsTouch(): boolean {
  const [isTouch, setIsTouch] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(hover: none), (pointer: coarse)');
    const update = () => setIsTouch(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);
  return isTouch;
}

export function MagneticButton({
  children,
  className = '',
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLButtonElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 320, damping: 22 });
  const sy = useSpring(y, { stiffness: 320, damping: 22 });

  const handleMove = (e: MouseEvent<HTMLButtonElement>) => {
    if (reduced || disabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.18;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.18;
    x.set(Math.max(-8, Math.min(8, dx)));
    y.set(Math.max(-6, Math.min(6, dy)));
  };

  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.button
      ref={ref}
      style={reduced ? undefined : { x: sx, y: sy }}
      whileTap={reduced || disabled ? undefined : { scale: 0.96 }}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      disabled={disabled}
      className={className}
      {...(props as Record<string, unknown>)}
    >
      {children}
    </motion.button>
  );
}

export function ProgressButton({
  loading,
  children,
  loadingText = 'Working...',
  className = '',
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  loading: boolean;
  loadingText?: string;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.button
      layout={!reduced}
      whileTap={reduced || disabled || loading ? undefined : { scale: 0.97 }}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 ${className}`}
      {...(props as Record<string, unknown>)}
    >
      <AnimatePresence mode="wait" initial={false}>
        {loading ? (
          <motion.span
            key="loading"
            initial={reduced ? undefined : { opacity: 0, scale: 0.9 }}
            animate={reduced ? undefined : { opacity: 1, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, scale: 0.9 }}
            className="inline-flex items-center gap-2"
          >
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{loadingText}</span>
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={reduced ? undefined : { opacity: 0, scale: 0.95 }}
            animate={reduced ? undefined : { opacity: 1, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, scale: 0.95 }}
            className="inline-flex items-center gap-2"
          >
            {children}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

export function HoldToConfirmButton({
  onConfirm,
  label = 'Hold to delete',
  holdMs = 1100,
  disabled = false,
  className = '',
}: {
  onConfirm: () => void;
  label?: string;
  holdMs?: number;
  disabled?: boolean;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  const stopHold = () => {
    if (timerRef.current !== null) {
      cancelAnimationFrame(timerRef.current);
      timerRef.current = null;
    }
    setProgress(0);
  };

  const startHold = () => {
    if (disabled) return;
    startRef.current = performance.now();
    const tick = (now: number) => {
      const pct = Math.min(1, (now - startRef.current) / holdMs);
      setProgress(pct);
      if (pct >= 1) {
        stopHold();
        onConfirm();
        return;
      }
      timerRef.current = requestAnimationFrame(tick);
    };
    timerRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => () => stopHold(), []);

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      startHold();
    }
  };

  const handleKeyUp = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      stopHold();
    }
  };

  return (
    <motion.button
      type="button"
      disabled={disabled}
      whileTap={reduced || disabled ? undefined : { scale: 0.96 }}
      onPointerDown={startHold}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      onPointerCancel={stopHold}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      aria-label={`${label} (press and hold)`}
      className={`relative overflow-hidden select-none inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${className}`}
    >
      <span
        aria-hidden="true"
        style={{ width: `${Math.round(progress * 100)}%` }}
        className="absolute inset-y-0 left-0 bg-rose-500/25 dark:bg-rose-500/35 transition-none"
      />
      <span className="relative z-10">{progress > 0 ? 'Keep holding...' : label}</span>
    </motion.button>
  );
}

export function TiltCard({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 260, damping: 24 });
  const sry = useSpring(ry, { stiffness: 260, damping: 24 });

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    if (reduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    rx.set(-py * 7);
    ry.set(px * 7);
  };

  const reset = () => {
    rx.set(0);
    ry.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      style={
        reduced
          ? undefined
          : {
              rotateX: srx,
              rotateY: sry,
              transformPerspective: 900,
            }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerList({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren: reduced ? 0 : 0.05 },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      variants={{
        hidden: reduced ? { opacity: 0 } : { opacity: 0, y: 12 },
        visible: reduced
          ? { opacity: 1 }
          : { opacity: 1, y: 0, transition: { duration: 0.28, ease: 'easeOut' } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AccordionItem({
  title,
  subtitle,
  children,
  defaultOpen = false,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-900/70 backdrop-blur-md overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">{title}</p>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
          )}
        </div>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: reduced ? 0 : 0.2 }}
          className="text-slate-500 dark:text-slate-400 shrink-0"
        >
          <ChevronDown className="w-5 h-5" />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduced ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: reduced ? 0.1 : 0.24, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-4 pt-1 text-sm text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-white/5">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function SkeletonBlock({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-slate-200/80 dark:bg-slate-800/80 ${className}`}
    />
  );
}

export function SquashToggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  const reduced = useReducedMotion();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
        checked ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <motion.span
        layout={!reduced}
        transition={{ type: 'spring', stiffness: 500, damping: 28 }}
        whileTap={reduced ? undefined : { scaleX: 1.25, scaleY: 0.85 }}
        className={`h-5 w-5 rounded-full bg-white shadow ${checked ? 'ml-auto' : ''}`}
      />
    </button>
  );
}

export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };
  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{copied ? 'Copied' : label}</span>
    </button>
  );
}

export function LiquidHeartButton({
  liked,
  count,
  onToggle,
}: {
  liked: boolean;
  count: number;
  onToggle: () => void;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.button
      type="button"
      onClick={onToggle}
      whileTap={reduced ? undefined : { scale: 0.86 }}
      aria-pressed={liked}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border transition-colors ${
        liked
          ? 'border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300'
          : 'border-slate-200 dark:border-white/15 bg-white/70 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300'
      }`}
    >
      <motion.span
        animate={liked && !reduced ? { scale: [1, 1.35, 0.92, 1] } : { scale: 1 }}
        transition={{ duration: 0.35 }}
      >
        <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-rose-500 text-rose-500' : ''}`} />
      </motion.span>
      <span>{count}</span>
    </motion.button>
  );
}

export function OriginMenu({
  trigger,
  children,
  align = 'right',
  widthClass = 'w-44',
  fullWidth = false,
  ariaLabel = 'Menu',
}: {
  trigger: (open: boolean) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'left' | 'right';
  widthClass?: string;
  fullWidth?: boolean;
  ariaLabel?: string;
}) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: globalThis.MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const toggle = () => {
    if (!open && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setOpenUp(window.innerHeight - rect.bottom < 220);
    }
    setOpen((o) => !o);
  };

  const origin = `${openUp ? 'bottom' : 'top'} ${align}`;

  return (
    <div ref={containerRef} className={fullWidth ? 'relative block w-full' : 'relative inline-block'}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
        className={`${fullWidth ? 'w-full text-left' : ''} focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-xl`}
      >
        {trigger(open)}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            aria-label={ariaLabel}
            style={{ transformOrigin: origin }}
            initial={
              reduced ? { opacity: 0 } : { opacity: 0, scale: 0.88, y: openUp ? 6 : -6 }
            }
            animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={
              reduced ? { opacity: 0 } : { opacity: 0, scale: 0.88, y: openUp ? 6 : -6 }
            }
            transition={
              reduced
                ? { duration: 0.08 }
                : { type: 'spring', stiffness: 440, damping: 28 }
            }
            className={`absolute ${align === 'right' ? 'right-0' : 'left-0'} ${
              openUp ? 'bottom-full mb-2' : 'top-full mt-2'
            } ${fullWidth ? 'w-full min-w-[10rem]' : widthClass} rounded-2xl border border-slate-200/90 dark:border-white/15 bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl shadow-2xl p-1.5 z-50 max-h-60 overflow-y-auto`}
          >
            {children(() => setOpen(false))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function OriginSelect<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  placeholder = 'Select...',
  className = '',
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  ariaLabel: string;
  placeholder?: string;
  className?: string;
}) {
  const selected = options.find((o) => o.value === value);
  return (
    <OriginMenu
      fullWidth
      align="left"
      ariaLabel={ariaLabel}
      trigger={(open) => (
        <span
          className={`w-full inline-flex items-center justify-between gap-2 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 ${className}`}
        >
          <span className="truncate">{selected ? selected.label : placeholder}</span>
          <ChevronDown
            className={`w-4 h-4 shrink-0 text-slate-500 transition-transform duration-150 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </span>
      )}
    >
      {(close) =>
        options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              onChange(opt.value);
            }}
            className={`w-full text-left rounded-xl px-3 py-2 text-xs sm:text-sm font-medium transition-colors flex items-center justify-between gap-2 ${
              opt.value === value
                ? 'bg-indigo-50 dark:bg-sky-950/60 text-indigo-700 dark:text-sky-300 font-semibold'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
            }`}
          >
            <span className="truncate">{opt.label}</span>
            {opt.value === value && <Check className="w-3.5 h-3.5 shrink-0" />}
          </button>
        ))
      }
    </OriginMenu>
  );
}

export function GlassModal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const [originOffset, setOriginOffset] = useState<{ x: number; y: number }>({ x: 0, y: 12 });

  useEffect(() => {
    if (open) {
      const el = document.activeElement as HTMLElement | null;
      if (el && typeof el.getBoundingClientRect === 'function' && el !== document.body) {
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2 - window.innerWidth / 2;
        const cy = rect.top + rect.height / 2 - window.innerHeight / 2;
        setOriginOffset({
          x: Math.max(-220, Math.min(220, cx * 0.45)),
          y: Math.max(-180, Math.min(180, cy * 0.45)),
        });
      } else {
        setOriginOffset({ x: 0, y: 12 });
      }
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={
              reduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.88, x: originOffset.x, y: originOffset.y }
            }
            animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, x: 0, y: 0 }}
            exit={
              reduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.88, x: originOffset.x, y: originOffset.y }
            }
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200/80 dark:border-white/15 bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl shadow-2xl p-6"
          >
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function RubberDrawer({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const dragY = useMotionValue(0);
  const opacity = useTransform(dragY, [0, 200], [1, 0.3]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            style={reduced ? undefined : { y: dragY, opacity }}
            drag={reduced ? false : 'y'}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.25}
            initial={reduced ? { opacity: 0 } : { x: '100%' }}
            animate={reduced ? { opacity: 1 } : { x: 0 }}
            exit={reduced ? { opacity: 0 } : { x: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 32 }}
            className="relative z-10 w-full max-w-md h-full overflow-y-auto border-l border-slate-200/80 dark:border-white/15 bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl shadow-2xl p-6"
          >
            <div className="flex items-center justify-between gap-4 mb-5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

const SCROLL_TICKS = 36;
const SUNSET_STOPS = ['#fbbf24', '#fb923c', '#f43f5e', '#c026d3', '#4f46e5'];

function sunsetColorAt(t: number): string {
  const idx = Math.min(
    SUNSET_STOPS.length - 1,
    Math.max(0, Math.round(t * (SUNSET_STOPS.length - 1)))
  );
  return SUNSET_STOPS[idx];
}

function ScrollTick({
  index,
  progress,
}: {
  index: number;
  progress: ReturnType<typeof useSpring>;
}) {
  const center = index / (SCROLL_TICKS - 1);
  const activeColor = sunsetColorAt(center);
  const scaleX = useTransform(
    progress,
    [center - 0.14, center, center + 0.14],
    [0.35, 1, 0.35]
  );
  const opacity = useTransform(
    progress,
    [center - 0.16, center, center + 0.16],
    [0.42, 1, 0.42]
  );
  const backgroundColor = useTransform(
    progress,
    [center - 0.1, center, center + 0.1],
    ['#475569', activeColor, '#475569']
  );

  return (
    <motion.span
      aria-hidden="true"
      style={{
        scaleX,
        opacity,
        backgroundColor,
        transformOrigin: '100% 50%',
      }}
      className="block h-[2px] w-4 rounded-full"
    />
  );
}

export function ScrollProgressBar() {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 30,
    restDelta: 0.001,
  });

  if (reduced) return null;

  return (
    <div
      aria-hidden="true"
      className="flex fixed right-1.5 sm:right-2.5 md:right-4 top-20 bottom-20 z-40 pointer-events-none flex-col items-end justify-between"
    >
      {Array.from({ length: SCROLL_TICKS }, (_, i) => (
        <ScrollTick key={i} index={i} progress={smoothProgress} />
      ))}
    </div>
  );
}

export function ScrollReveal({
  children,
  className = '',
  delay = 0,
  y = 26,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.55,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Section header that sits open at rest, morphs into a frosted capsule while
 * scrolling through its section, and smoothly merges into the top Dynamic Island
 * when the section completes (emerging back out when scrolling upwards).
 */
export function StickyCapsuleHeader({
  children,
  topOffset = 76,
  absorbThreshold = 230,
  className = '',
}: {
  children: ReactNode;
  topOffset?: number;
  absorbThreshold?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [docked, setDocked] = useState(false);
  const [absorbed, setAbsorbed] = useState(false);
  const prevAbsorbed = useRef(false);

  useEffect(() => {
    const check = () => {
      const sentinel = sentinelRef.current;
      if (!sentinel) return;
      const top = sentinel.getBoundingClientRect().top;
      const parentBottom = sentinel.parentElement?.getBoundingClientRect().bottom ?? Infinity;

      const nextDocked = top <= topOffset;
      const nextAbsorbed = nextDocked && parentBottom <= absorbThreshold;

      setDocked(nextDocked);
      setAbsorbed(nextAbsorbed);

      if (nextAbsorbed && !prevAbsorbed.current) {
        window.dispatchEvent(new CustomEvent('rnc-island-absorb'));
      }
      prevAbsorbed.current = nextAbsorbed;
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check, { passive: true });
    return () => {
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
  }, [topOffset, absorbThreshold]);

  return (
    <>
      <div ref={sentinelRef} aria-hidden="true" className="h-px w-full pointer-events-none" />
      <div className={`sticky top-18 z-30 flex justify-center pointer-events-none py-1.5 ${className}`}>
        <motion.div
          layout={!reduced}
          animate={
            reduced
              ? { opacity: absorbed ? 0 : 1 }
              : absorbed
                ? {
                    y: -58,
                    scaleX: 0.38,
                    scaleY: 0.52,
                    opacity: 0,
                    filter: 'blur(3px)',
                  }
                : {
                    y: 0,
                    scaleX: docked ? 0.96 : 1,
                    scaleY: docked ? 0.96 : 1,
                    opacity: 1,
                    filter: 'blur(0px)',
                  }
          }
          transition={
            reduced
              ? { duration: 0.1 }
              : {
                  duration: 1.8,
                  ease: [0.16, 1, 0.3, 1],
                  opacity: { duration: 1.6, ease: [0.4, 0, 0.2, 1] },
                }
          }
          className={`inline-flex flex-col items-center justify-center rounded-full border will-change-transform transition-[background-color,border-color,box-shadow,padding,backdrop-filter] duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            absorbed ? 'pointer-events-none' : 'pointer-events-auto'
          } ${
            docked
              ? 'px-7 sm:px-9 py-2.5 border-[#e6e5e2] dark:border-white/15 bg-white/85 dark:bg-[#141418]/90 backdrop-blur-xl backdrop-saturate-180 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.85),0_12px_32px_rgba(0,0,0,0.10)] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.16),0_12px_32px_rgba(0,0,0,0.5)]'
              : 'px-3 py-1 border-transparent bg-transparent shadow-none'
          }`}
        >
          {children}
        </motion.div>
      </div>
    </>
  );
}

