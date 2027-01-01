import type { WsTask } from './types';

export function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isTaskOverdue(task?: WsTask | null): boolean {
  if (!task?.dueDate || task.status === 'DONE') return false;
  return task.dueDate < getLocalTodayIso();
}

export function isTaskDueThisWeek(task?: WsTask | null): boolean {
  if (!task?.dueDate || task.status === 'DONE') return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekEnd = new Date(today);
  weekEnd.setDate(today.getDate() + 7);
  const due = new Date(`${task.dueDate}T00:00:00`);
  return due <= weekEnd;
}

export function formatShortDate(dateStr?: string | null): string {
  if (!dateStr) return 'No date';
  const date = new Date(`${dateStr}T00:00:00`);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const PRIORITY_ORDER: Record<string, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 };

export function pickNextTask(tasks: WsTask[]): { task: WsTask; reason: string } | null {
  const open = tasks.filter((t) => t.status !== 'DONE');
  if (open.length === 0) return null;

  const sorted = [...open].sort((a, b) => {
    const aOver = isTaskOverdue(a);
    const bOver = isTaskOverdue(b);
    if (aOver !== bOver) return aOver ? -1 : 1;

    if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
      return a.dueDate.localeCompare(b.dueDate);
    }
    if (Boolean(a.dueDate) !== Boolean(b.dueDate)) {
      return a.dueDate ? -1 : 1;
    }

    return (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9);
  });

  const chosen = sorted[0];
  let reason = `${chosen.priority} priority`;
  if (isTaskOverdue(chosen)) {
    reason = `Overdue (was due ${chosen.dueDate})`;
  } else if (chosen.dueDate) {
    reason = `Nearest due date (${chosen.dueDate})`;
  }
  return { task: chosen, reason };
}

export function escapeCsvCell(value: unknown): string {
  let str = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export function downloadCsv(filename: string, rows: unknown[][]) {
  const csvContent = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

