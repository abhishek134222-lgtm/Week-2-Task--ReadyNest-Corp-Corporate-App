import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, AlertCircle, Info, X, RotateCcw } from 'lucide-react';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastOptions {
  title: string;
  description?: string;
  variant?: ToastVariant;
  durationMs?: number;
  onUndo?: () => void;
}

interface ToastItem extends ToastOptions {
  id: string;
  createdAt: number;
  durationMs: number;
}

interface ToastContextValue {
  pushToast: (opts: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

function ToastCard({
  toast,
  onDismiss,
}: {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}) {
  const reduced = useReducedMotion();
  const [remainingPct, setRemainingPct] = useState(100);

  useEffect(() => {
    const start = Date.now();
    const interval = toast.onUndo
      ? setInterval(() => {
          const elapsed = Date.now() - start;
          setRemainingPct(Math.max(0, 100 - (elapsed / toast.durationMs) * 100));
        }, 50)
      : null;

    const timer = setTimeout(() => onDismiss(toast.id), toast.durationMs);
    return () => {
      clearTimeout(timer);
      if (interval) clearInterval(interval);
    };
  }, [toast.id, toast.durationMs, toast.onUndo, onDismiss]);

  const Icon =
    toast.variant === 'success'
      ? CheckCircle2
      : toast.variant === 'error'
        ? AlertCircle
        : Info;

  const iconColor =
    toast.variant === 'success'
      ? 'text-emerald-500'
      : toast.variant === 'error'
        ? 'text-rose-500'
        : 'text-sky-500';

  const radius = 10;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (remainingPct / 100) * circumference;

  return (
    <motion.div
      layout
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.95 }}
      animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, x: 80, scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
      drag={reduced ? false : 'x'}
      dragConstraints={{ left: 0, right: 180 }}
      dragElastic={0.35}
      onDragEnd={(_, info) => {
        if (info.offset.x > 70 || info.velocity.x > 300) {
          onDismiss(toast.id);
        }
      }}
      role="status"
      aria-live="polite"
      className="pointer-events-auto w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200/80 dark:border-white/15 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-xl p-3.5 flex items-start gap-3 cursor-grab active:cursor-grabbing"
    >
      <Icon className={`w-5 h-5 mt-0.5 shrink-0 ${iconColor}`} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
          {toast.title}
        </p>
        {toast.description && (
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 break-words">
            {toast.description}
          </p>
        )}
        {toast.onUndo && (
          <button
            type="button"
            onClick={() => {
              toast.onUndo?.();
              onDismiss(toast.id);
            }}
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline focus:outline-none"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" className="w-4 h-4 -rotate-90">
              <circle
                cx="12"
                cy="12"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.2"
                strokeWidth="2.5"
              />
              <circle
                cx="12"
                cy="12"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
              />
            </svg>
            <RotateCcw className="w-3.5 h-3.5" />
            Undo
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 rounded-lg"
      >
        <X className="w-4 h-4" />
      </button>
    </motion.div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((opts: ToastOptions) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [
      ...prev.slice(-3),
      {
        ...opts,
        id,
        createdAt: Date.now(),
        durationMs: opts.durationMs ?? (opts.onUndo ? 6000 : 4200),
      },
    ]);
  }, []);

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div className="fixed bottom-20 md:bottom-5 right-4 z-50 flex flex-col gap-2.5 pointer-events-none">
        <AnimatePresence mode="popLayout">
          {toasts.map((t) => (
            <ToastCard key={t.id} toast={t} onDismiss={dismiss} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

