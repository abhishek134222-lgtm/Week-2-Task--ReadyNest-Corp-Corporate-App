import { useEffect, type ReactNode } from 'react';
import { X, type LucideIcon } from 'lucide-react';

export function WsStatCard({
  label,
  value,
  icon: Icon,
  tone = 'slate',
}: {
  label: string;
  value: number | string;
  icon: LucideIcon;
  tone?: 'slate' | 'blue' | 'amber' | 'green' | 'red';
}) {
  const toneClass: Record<string, string> = {
    slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
    blue: 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
    amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    green: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
    red: 'bg-red-50 text-red-700 dark:bg-red-950/70 dark:text-red-300',
  };

  return (
    <div className="ws-card p-5 flex items-center justify-between gap-4 shadow-xs">
      <div className="min-w-0">
        <p className="text-xs font-medium ws-muted truncate">{label}</p>
        <p className="text-2xl font-bold ws-text mt-1">{value}</p>
      </div>
      <div className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${toneClass[tone]}`}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
  );
}

export function WsModal({
  open,
  title,
  onClose,
  maxWidth = 'max-w-lg',
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  maxWidth?: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`ws-card w-full ${maxWidth} max-h-[calc(100vh-1.5rem)] sm:max-h-[90vh] shadow-xl flex flex-col overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[var(--ws-border)]">
          <h3 className="text-sm sm:text-base font-semibold ws-text ws-wrap">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg ws-muted hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-4 sm:p-5 overflow-y-auto ws-wrap">{children}</div>
      </div>
    </div>
  );
}

