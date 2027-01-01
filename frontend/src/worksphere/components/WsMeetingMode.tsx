import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { WsMemberSummary, WsTask } from '../types';
import { isTaskOverdue } from '../utils';

export function WsMeetingMode({
  open,
  onClose,
  members,
  tasks,
}: {
  open: boolean;
  onClose: () => void;
  members: WsMemberSummary[];
  tasks: WsTask[];
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (open) setIndex(0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && members.length > 0) {
        setIndex((i) => (i + 1) % members.length);
      } else if (e.key === 'ArrowLeft' && members.length > 0) {
        setIndex((i) => (i - 1 + members.length) % members.length);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, members.length, onClose]);

  if (!open) return null;

  const member = members[index] || null;
  const weekAgo = new Date();
  weekAgo.setHours(0, 0, 0, 0);
  weekAgo.setDate(weekAgo.getDate() - 6);

  const memberTasks = member ? tasks.filter((t) => t.assignedToId === member.id) : [];
  const openTasks = memberTasks.filter((t) => t.status !== 'DONE');
  const overdueTasks = openTasks.filter(isTaskOverdue);
  const completedThisWeek = memberTasks.filter(
    (t) => t.status === 'DONE' && t.completedAt && new Date(`${t.completedAt}T00:00:00`) >= weekAgo
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-[var(--ws-page)] flex flex-col overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Meeting Mode"
    >
      <header className="sticky top-0 z-10 bg-[var(--ws-surface)] border-b border-[var(--ws-border)] px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider ws-muted">
            Meeting Mode {members.length > 0 ? `• ${index + 1} of ${members.length}` : ''}
          </p>
          <h2 className="text-lg font-bold ws-text">{member ? member.name : 'No team members'}</h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={members.length <= 1}
            onClick={() => setIndex((i) => (i - 1 + members.length) % members.length)}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] disabled:opacity-40 cursor-pointer"
            aria-label="Previous team member"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={members.length <= 1}
            onClick={() => setIndex((i) => (i + 1) % members.length)}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] disabled:opacity-40 cursor-pointer"
            aria-label="Next team member"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="ws-btn-primary min-h-[40px] inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium cursor-pointer"
          >
            <X className="h-4 w-4" />
            <span>Exit (Esc)</span>
          </button>
        </div>
      </header>

      <div className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-8 space-y-6">
        {!member ? (
          <div className="ws-card p-8 text-center text-sm ws-muted">
            Add members to your teams to review them in Meeting Mode.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="ws-card p-5">
                <p className="text-xs font-medium ws-muted">Open Tasks</p>
                <p className="text-3xl font-bold ws-text mt-1">{openTasks.length}</p>
              </div>
              <div className="ws-card p-5">
                <p className="text-xs font-medium ws-muted">Overdue</p>
                <p className="text-3xl font-bold text-red-600 mt-1">{overdueTasks.length}</p>
              </div>
              <div className="ws-card p-5">
                <p className="text-xs font-medium ws-muted">Completed This Week</p>
                <p className="text-3xl font-bold text-emerald-600 mt-1">{completedThisWeek.length}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="ws-card p-5 space-y-3">
                <h3 className="text-sm font-semibold ws-text">Open &amp; Overdue ({openTasks.length})</h3>
                {openTasks.length === 0 ? (
                  <p className="text-xs ws-muted">No open tasks assigned.</p>
                ) : (
                  <div className="ws-divide">
                    {openTasks.map((t) => {
                      const overdue = isTaskOverdue(t);
                      return (
                        <div key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-medium ws-text truncate">{t.title}</p>
                            <p className="text-xs ws-muted">
                              {t.projectName} • {t.status.replace('_', ' ')} • {t.priority}
                            </p>
                          </div>
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${
                              overdue
                                ? 'bg-red-50 text-red-700 dark:bg-red-950/70 dark:text-red-300 font-semibold'
                                : 'ws-muted'
                            }`}
                          >
                            {t.dueDate || 'No due date'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="ws-card p-5 space-y-3">
                <h3 className="text-sm font-semibold ws-text">
                  Completed This Week ({completedThisWeek.length})
                </h3>
                {completedThisWeek.length === 0 ? (
                  <p className="text-xs ws-muted">No tasks completed this week yet.</p>
                ) : (
                  <div className="ws-divide">
                    {completedThisWeek.map((t) => (
                      <div key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium ws-text truncate">{t.title}</p>
                          <p className="text-xs ws-muted">{t.projectName}</p>
                        </div>
                        <span className="text-xs text-emerald-700 dark:text-emerald-300 font-medium shrink-0">
                          {t.completedAt}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <p className="text-xs ws-muted text-center">
              Tip: Use Left / Right arrow keys to switch members, or Escape to exit.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

