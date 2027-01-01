import { useEffect, useMemo, useState } from 'react';
import { BarChart3, CheckCircle2, Clock, Download, Folder } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../lib/api';
import { createWorkSphereApi } from '../api';
import type { WsDashboardSummary, WsTaskPriority, WsTaskStatus } from '../types';
import { downloadCsv, getLocalTodayIso } from '../utils';
import { WsStatCard } from '../components/WsUi';

export function WsReportsView() {
  const { token } = useAuth();
  const { pushToast } = useToast();
  const api = useMemo(() => createWorkSphereApi(token), [token]);

  const [summary, setSummary] = useState<WsDashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    void (async () => {
      setLoading(true);
      setError('');
      try {
        setSummary(await api.dashboardSummary());
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load reports.');
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  function exportCsv() {
    if (!summary) return;
    const rows: unknown[][] = [
      ['Project', 'Team', 'Manager', 'Status', 'Completed Tasks', 'Total Tasks', 'Due Date'],
      ...(summary.projectProgress || []).map((p) => [
        p.name,
        p.teamName,
        p.managerName,
        p.status,
        p.completedTasks,
        p.totalTasks,
        p.dueDate || '',
      ]),
    ];
    downloadCsv(`worksphere-report-${getLocalTodayIso()}.csv`, rows);
    pushToast({ title: 'Report exported as CSV', variant: 'success' });
  }

  const totalTasks = (summary?.openTasks ?? 0) + (summary?.completedTasks ?? 0);
  const completionRate =
    totalTasks > 0 ? Math.round(((summary?.completedTasks ?? 0) / totalTasks) * 100) : 0;

  return (
    <div className="space-y-6 ws-page-enter">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold ws-text">Reports</h1>
          <p className="text-sm ws-muted mt-0.5">
            Real-time project progress, task distribution, and deadline health.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={loading || !summary}
          className="ws-btn-primary min-h-[40px] inline-flex items-center gap-2 rounded-lg disabled:opacity-50 text-xs font-medium px-4 py-2 cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span>Export CSV</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/60 px-4 py-3 text-sm text-red-700 dark:text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-5 animate-pulse">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="ws-card p-5 h-24">
                <div className="h-3 w-20 rounded bg-slate-200 dark:bg-slate-700 mb-3" />
                <div className="h-7 w-12 rounded bg-slate-200 dark:bg-slate-700" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[0, 1].map((i) => (
              <div key={i} className="ws-card p-5 h-44 bg-slate-100/50 dark:bg-slate-800/30" />
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <WsStatCard label="Projects" value={summary?.totalProjects ?? 0} icon={Folder} tone="slate" />
            <WsStatCard label="Open Tasks" value={summary?.openTasks ?? 0} icon={BarChart3} tone="blue" />
            <WsStatCard label="Due Soon (7d)" value={summary?.dueSoonTasks ?? 0} icon={Clock} tone="amber" />
            <WsStatCard label="Completion Rate" value={`${completionRate}%`} icon={CheckCircle2} tone="green" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="ws-card p-5 space-y-4">
              <h2 className="text-base font-semibold ws-text">Tasks by Status</h2>
              {(['TODO', 'IN_PROGRESS', 'DONE'] as WsTaskStatus[]).map((st) => {
                const count = summary?.tasksByStatus?.[st] ?? 0;
                const pct = totalTasks > 0 ? Math.round((count / totalTasks) * 100) : 0;
                const barColor =
                  st === 'DONE' ? 'bg-emerald-600' : st === 'IN_PROGRESS' ? 'bg-blue-600' : 'bg-slate-500';
                return (
                  <div key={st}>
                    <div className="flex justify-between text-xs font-medium ws-muted mb-1">
                      <span>{st.replace('_', ' ')}</span>
                      <span>
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className={`h-full rounded-full ws-bar-grow ${barColor}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="ws-card p-5 space-y-4">
              <h2 className="text-base font-semibold ws-text">Tasks by Priority</h2>
              {(['HIGH', 'MEDIUM', 'LOW'] as WsTaskPriority[]).map((pr) => {
                const count = summary?.tasksByPriority?.[pr] ?? 0;
                const pct = totalTasks > 0 ? Math.round((count / totalTasks) * 100) : 0;
                const barColor =
                  pr === 'HIGH'
                    ? 'bg-amber-500'
                    : pr === 'MEDIUM'
                      ? 'bg-[#26344B] dark:bg-blue-400'
                      : 'bg-slate-400';
                return (
                  <div key={pr}>
                    <div className="flex justify-between text-xs font-medium ws-muted mb-1">
                      <span>{pr}</span>
                      <span>
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className={`h-full rounded-full ws-bar-grow ${barColor}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="ws-card overflow-hidden">
            <div className="px-4 sm:px-5 py-4 border-b border-[var(--ws-border)]">
              <h2 className="text-base font-semibold ws-text">Project Completion Summary</h2>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden ws-divide">
              {(summary?.projectProgress || []).map((p) => (
                <div key={p.id} className="p-4 space-y-2 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="text-sm font-semibold ws-text ws-wrap">{p.name}</p>
                    <span className="ws-raised px-2 py-0.5 rounded-full font-medium shrink-0">
                      {p.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="ws-muted ws-wrap">
                    Team: {p.teamName} • Manager: {p.managerName}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 ws-muted">
                    <span>
                      Tasks: {p.completedTasks} / {p.totalTasks}
                    </span>
                    <span>Due: {p.dueDate || '—'}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden md:block">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="ws-table-head text-xs font-semibold">
                    <th className="py-3 px-5">Project</th>
                    <th className="py-3 px-5">Team</th>
                    <th className="py-3 px-5">Manager</th>
                    <th className="py-3 px-5">Status</th>
                    <th className="py-3 px-5">Tasks Completed</th>
                    <th className="py-3 px-5">Due Date</th>
                  </tr>
                </thead>
                <tbody className="ws-divide text-sm">
                  {(summary?.projectProgress || []).map((p) => (
                    <tr key={p.id}>
                      <td className="py-3.5 px-5 font-medium ws-text ws-wrap">{p.name}</td>
                      <td className="py-3.5 px-5 ws-muted ws-wrap">{p.teamName}</td>
                      <td className="py-3.5 px-5 ws-muted ws-wrap">{p.managerName}</td>
                      <td className="py-3.5 px-5 ws-muted whitespace-nowrap">{p.status.replace('_', ' ')}</td>
                      <td className="py-3.5 px-5 ws-muted whitespace-nowrap">
                        {p.completedTasks} / {p.totalTasks}
                      </td>
                      <td className="py-3.5 px-5 ws-muted whitespace-nowrap">{p.dueDate || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

