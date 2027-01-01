import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Award, CheckCircle2, Clock, Copy, Download, History, RotateCcw, Search, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../lib/api';
import { createWorkSphereApi } from '../api';
import type { WsMemberSummary, WsProjectProgress, WsTask, WsTaskHistoryResponse } from '../types';
import { downloadCsv, getLocalTodayIso } from '../utils';
import { WsModal, WsStatCard } from '../components/WsUi';

function getTimeBucket(completedAtStr?: string | null): 'This week' | 'Last week' | 'Older' {
  if (!completedAtStr) return 'Older';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const completed = new Date(`${completedAtStr}T00:00:00`);
  const diffDays = Math.floor((today.getTime() - completed.getTime()) / 86400000);
  if (diffDays <= 6) return 'This week';
  if (diffDays <= 13) return 'Last week';
  return 'Older';
}

function getTimeliness(task: WsTask): string {
  if (!task.dueDate || !task.completedAt) return '';
  return task.completedAt > task.dueDate ? 'Late' : 'On time';
}

export function WsHistoryView() {
  const { user, token } = useAuth();
  const { pushToast } = useToast();
  const api = useMemo(() => createWorkSphereApi(token), [token]);
  const isManagerOrAdmin = user?.role === 'MANAGER' || user?.role === 'ADMIN';

  const [history, setHistory] = useState<WsTaskHistoryResponse>({
    content: [],
    page: 0,
    size: 20,
    totalElements: 0,
    totalPages: 0,
    completed: 0,
    onTime: 0,
    late: 0,
  });
  const [projects, setProjects] = useState<WsProjectProgress[]>([]);
  const [assignees, setAssignees] = useState<WsMemberSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [projectId, setProjectId] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const [sentKudosTaskIds, setSentKudosTaskIds] = useState<Set<number>>(new Set());
  const [kudosTarget, setKudosTarget] = useState<WsTask | null>(null);
  const [kudosMessage, setKudosMessage] = useState('');
  const [kudosError, setKudosError] = useState('');
  const [sendingKudos, setSendingKudos] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const [summary, assigneeList, sentKudos] = await Promise.all([
          api.dashboardSummary(),
          isManagerOrAdmin ? api.assignees().catch(() => []) : Promise.resolve([]),
          isManagerOrAdmin ? api.kudosSent().catch(() => []) : Promise.resolve([]),
        ]);
        setProjects(summary.projectProgress || []);
        setAssignees(assigneeList);
        setSentKudosTaskIds(new Set(sentKudos.map((k) => k.taskId)));
      } catch {
        // Optional lookup failure
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function loadHistory(targetPage = page) {
    setLoading(true);
    setError('');
    try {
      const data = await api.taskHistory({
        page: targetPage,
        size: 20,
        search: search.trim() || undefined,
        projectId: projectId || undefined,
        assigneeId: isManagerOrAdmin ? assigneeId || undefined : undefined,
        from: from || undefined,
        to: to || undefined,
      });
      setHistory(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load task history.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadHistory(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, search, projectId, assigneeId, from, to, token]);

  const grouped = useMemo(() => {
    const groups: Record<'This week' | 'Last week' | 'Older', WsTask[]> = {
      'This week': [],
      'Last week': [],
      Older: [],
    };
    for (const task of history.content) {
      groups[getTimeBucket(task.completedAt)].push(task);
    }
    return groups;
  }, [history.content]);

  const hasFilters = Boolean(search.trim() || projectId || assigneeId || from || to);

  async function handleExportCsv() {
    setExporting(true);
    try {
      const all: WsTask[] = [];
      let cur = 0;
      let totalPages = 1;
      do {
        const res = await api.taskHistory({
          page: cur,
          size: 100,
          search: search.trim() || undefined,
          projectId: projectId || undefined,
          assigneeId: isManagerOrAdmin ? assigneeId || undefined : undefined,
          from: from || undefined,
          to: to || undefined,
        });
        all.push(...res.content);
        totalPages = res.totalPages;
        cur += 1;
      } while (cur < totalPages);

      const rows: unknown[][] = [
        ['Task', 'Project', 'Assignee', 'Priority', 'Due Date', 'Completed Date', 'Timeliness'],
        ...all.map((t) => [
          t.title,
          t.projectName,
          t.assignedToName || 'Unassigned',
          t.priority,
          t.dueDate || '',
          t.completedAt || '',
          getTimeliness(t),
        ]),
      ];
      downloadCsv(`worksphere-task-history-${getLocalTodayIso()}.csv`, rows);
      pushToast({ title: `Exported ${all.length} completed task(s)`, variant: 'success' });
    } catch (err) {
      pushToast({
        title: 'Export failed',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setExporting(false);
    }
  }

  async function handleCopyWeeklySummary() {
    const thisWeek = grouped['This week'];
    const lines = [
      `WorkSphere Weekly Summary (${getLocalTodayIso()})`,
      `Completed: ${history.completed} | On time: ${history.onTime} | Late: ${history.late}`,
      '',
      ...(thisWeek.length === 0
        ? ['No tasks completed this week.']
        : thisWeek.map((t) => {
            const timeliness = getTimeliness(t);
            return `- ${t.title} [${t.projectName}] (${t.assignedToName || 'Unassigned'})${
              timeliness ? ` — ${timeliness}` : ''
            }`;
          })),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      pushToast({ title: 'Weekly summary copied', variant: 'success' });
    } catch {
      pushToast({ title: 'Unable to copy to clipboard', variant: 'error' });
    }
  }

  async function handleReopen(task: WsTask) {
    if (!window.confirm(`Reopen "${task.title}" and move it back to To Do?`)) return;
    try {
      await api.updateTaskStatus(task.id, 'TODO');
      pushToast({ title: `Reopened "${task.title}"`, variant: 'success' });
      await loadHistory();
    } catch (err) {
      pushToast({
        title: 'Failed to reopen task',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    }
  }

  async function handleSendKudos(e: FormEvent) {
    e.preventDefault();
    if (!kudosTarget) return;
    setKudosError('');
    const trimmed = kudosMessage.trim();
    if (!trimmed) {
      setKudosError('Please enter a short kudos message.');
      return;
    }
    setSendingKudos(true);
    try {
      await api.sendKudos(kudosTarget.id, trimmed);
      setSentKudosTaskIds((prev) => new Set([...prev, kudosTarget.id]));
      pushToast({ title: `Kudos sent to ${kudosTarget.assignedToName}`, variant: 'success' });
      setKudosTarget(null);
      setKudosMessage('');
    } catch (err) {
      setKudosError(err instanceof ApiError ? err.message : 'Failed to send kudos.');
    } finally {
      setSendingKudos(false);
    }
  }

  return (
    <div className="space-y-6 ws-page-enter">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold ws-text">Task History</h1>
          <p className="text-sm ws-muted mt-0.5">
            Completed work archive, delivery timeliness, kudos, and weekly summaries.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleCopyWeeklySummary()}
            disabled={loading}
            className="min-h-[40px] inline-flex items-center gap-2 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] px-3.5 py-2 text-xs font-medium ws-text disabled:opacity-50 cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>Copy weekly summary</span>
          </button>
          <button
            type="button"
            onClick={() => void handleExportCsv()}
            disabled={loading || exporting || history.totalElements === 0}
            className="ws-btn-primary min-h-[40px] inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium disabled:opacity-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/60 px-4 py-3 text-sm text-red-700 dark:text-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <WsStatCard label="Completed" value={history.completed} icon={History} tone="slate" />
        <WsStatCard label="On Time" value={history.onTime} icon={CheckCircle2} tone="green" />
        <WsStatCard label="Late" value={history.late} icon={Clock} tone="amber" />
      </div>

      <div className="ws-card p-3 flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:flex-1 sm:min-w-[180px]">
          <Search className="h-4 w-4 ws-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(0);
              setSearch(e.target.value);
            }}
            placeholder="Search completed tasks..."
            className="ws-input w-full min-h-[40px] rounded-lg pl-9 pr-3 py-2 text-sm"
          />
        </div>

        <select
          value={projectId}
          onChange={(e) => {
            setPage(0);
            setProjectId(e.target.value);
          }}
          className="ws-select w-full sm:w-auto min-h-[40px] rounded-lg px-3 py-2 text-xs font-medium"
        >
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        {isManagerOrAdmin && (
          <select
            value={assigneeId}
            onChange={(e) => {
              setPage(0);
              setAssigneeId(e.target.value);
            }}
            className="ws-select w-full sm:w-auto min-h-[40px] rounded-lg px-3 py-2 text-xs font-medium"
          >
            <option value="">All Assignees</option>
            {assignees.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        )}

        <input
          type="date"
          value={from}
          onChange={(e) => {
            setPage(0);
            setFrom(e.target.value);
          }}
          className="ws-input w-full sm:w-auto min-h-[40px] rounded-lg px-3 py-2 text-xs"
        />
        <input
          type="date"
          value={to}
          onChange={(e) => {
            setPage(0);
            setTo(e.target.value);
          }}
          className="ws-input w-full sm:w-auto min-h-[40px] rounded-lg px-3 py-2 text-xs"
        />

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setPage(0);
              setSearch('');
              setProjectId('');
              setAssigneeId('');
              setFrom('');
              setTo('');
            }}
            className="min-h-[40px] inline-flex items-center gap-1 rounded-lg border border-[var(--ws-border)] px-3 py-2 text-xs font-medium ws-muted cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="ws-card ws-divide animate-pulse">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="p-4 space-y-2">
              <div className="h-4 w-1/2 rounded bg-slate-200 dark:bg-slate-700" />
              <div className="h-3 w-2/3 rounded bg-slate-100 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      ) : history.content.length === 0 ? (
        <div className="ws-card p-10 text-center space-y-2">
          <History className="h-8 w-8 ws-muted mx-auto" />
          <p className="text-sm font-semibold ws-text">No completed tasks found</p>
          <p className="text-xs ws-muted">Completed tasks appear here automatically.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {(['This week', 'Last week', 'Older'] as const).map((bucket) => {
            const items = grouped[bucket];
            if (items.length === 0) return null;
            return (
              <section key={bucket} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold uppercase tracking-wider ws-muted">{bucket}</h2>
                  <span className="text-xs font-medium ws-muted">{items.length}</span>
                </div>
                <div className="ws-card ws-divide">
                  {items.map((task) => {
                    const timeliness = getTimeliness(task);
                    const canReopen = task.assignedToId === user?.id;
                    const canSendKudos =
                      isManagerOrAdmin && task.assignedToId && task.assignedToId !== user?.id;
                    const alreadySent = sentKudosTaskIds.has(task.id);
                    return (
                      <div key={task.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold ws-text ws-wrap">{task.title}</p>
                            {timeliness && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                                  timeliness === 'Late'
                                    ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300'
                                    : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                                }`}
                              >
                                {timeliness}
                              </span>
                            )}
                            {alreadySent && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ws-raised">
                                <Award className="h-3 w-3 text-amber-500" />
                                Kudos sent
                              </span>
                            )}
                          </div>
                          <p className="text-xs ws-muted">
                            {task.projectName} • {task.assignedToName || 'Unassigned'} • Completed{' '}
                            {task.completedAt || '—'}
                            {task.dueDate ? ` (Due ${task.dueDate})` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {canSendKudos && !alreadySent && (
                            <button
                              type="button"
                              onClick={() => {
                                setKudosTarget(task);
                                setKudosMessage('');
                                setKudosError('');
                              }}
                              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[var(--ws-border)] px-3 py-1.5 text-xs font-medium ws-text cursor-pointer"
                            >
                              <Award className="h-3.5 w-3.5 text-amber-500" />
                              <span>Send Kudos</span>
                            </button>
                          )}
                          {canReopen && (
                            <button
                              type="button"
                              onClick={() => void handleReopen(task)}
                              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[var(--ws-border)] px-3 py-1.5 text-xs font-medium ws-text cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Reopen</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {history.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs ws-muted">
                Page {history.page + 1} of {history.totalPages} ({history.totalElements} total)
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={history.page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="min-h-[38px] rounded-lg border border-[var(--ws-border)] px-3.5 py-1.5 text-xs font-medium ws-text disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={history.page + 1 >= history.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="min-h-[38px] rounded-lg border border-[var(--ws-border)] px-3.5 py-1.5 text-xs font-medium ws-text disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <WsModal
        open={Boolean(kudosTarget)}
        title={kudosTarget ? `Send Kudos to ${kudosTarget.assignedToName}` : 'Send Kudos'}
        onClose={() => setKudosTarget(null)}
      >
        {kudosTarget && (
          <form onSubmit={handleSendKudos} className="space-y-4">
            <p className="text-xs ws-muted">
              Task: <span className="font-medium ws-text">{kudosTarget.title}</span>
            </p>
            {kudosError && (
              <div className="rounded-lg border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/60 px-3 py-2 text-sm text-red-700 dark:text-red-200">
                {kudosError}
              </div>
            )}
            <div>
              <label className="block text-sm font-medium ws-text mb-1">
                Message (max 200 characters)
              </label>
              <textarea
                rows={3}
                maxLength={200}
                value={kudosMessage}
                onChange={(e) => setKudosMessage(e.target.value)}
                placeholder="Great turnaround on this deliverable!"
                className="ws-textarea w-full rounded-lg px-3 py-2 text-sm"
              />
              <p className="text-[11px] ws-muted mt-1 text-right">{kudosMessage.trim().length}/200</p>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setKudosTarget(null)}
                className="min-h-[40px] rounded-lg border border-[var(--ws-border)] px-4 py-2 text-sm font-medium ws-muted cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={sendingKudos}
                className="ws-btn-primary min-h-[40px] rounded-lg disabled:opacity-60 px-4 py-2 text-sm font-medium cursor-pointer"
              >
                {sendingKudos ? 'Sending...' : 'Send Kudos'}
              </button>
            </div>
          </form>
        )}
      </WsModal>
    </div>
  );
}

