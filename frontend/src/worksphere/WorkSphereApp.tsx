import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  Folder,
  History,
  LayoutDashboard,
  Menu,
  Moon,
  Plus,
  Presentation,
  Sparkles,
  Sun,
  Trash2,
  UsersRound,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { DynamicIslandShell } from '../components/DynamicIslandShell';
import { ApiError } from '../lib/api';
import type { Team } from '../types';
import { createWorkSphereApi } from './api';
import type {
  WsAssigneeWorkload,
  WsDashboardSummary,
  WsKudos,
  WsProjectProgress,
  WsTask,
  WsTaskPriority,
  WsTaskStatus,
} from './types';
import { getLocalTodayIso, pickNextTask } from './utils';
import { WsDueThisWeekList, WsTaskDistributionCharts } from './components/WsInsights';
import { WsKanbanBoard } from './components/WsKanbanBoard';
import { WsMeetingMode } from './components/WsMeetingMode';
import { WsModal, WsStatCard } from './components/WsUi';
import { WsHistoryView } from './views/WsHistoryView';
import { WsProjectsView } from './views/WsProjectsView';
import { WsReportsView } from './views/WsReportsView';
import './worksphere.css';

type WsTab = 'overview' | 'tasks' | 'projects' | 'history' | 'reports';

const VALID_WS_TABS = new Set<WsTab>(['overview', 'tasks', 'projects', 'history', 'reports']);

function getInitials(name?: string | null): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : parts[0].slice(0, 2).toUpperCase();
}

export function WorkSphereApp() {
  const { user, token, dashboardPath, serverStatus } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const { pushToast } = useToast();
  const api = useMemo(() => createWorkSphereApi(token), [token]);

  const role = user?.role ?? 'EMPLOYEE';
  const isAdmin = role === 'ADMIN';
  const isManager = role === 'MANAGER';
  const canManage = isAdmin || isManager;

  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') as WsTab | null;
  const activeTab: WsTab = rawTab && VALID_WS_TABS.has(rawTab) ? rawTab : 'overview';
  const setActiveTab = (tab: WsTab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'overview') {
      next.delete('tab');
    } else {
      next.set('tab', tab);
    }
    setSearchParams(next, { replace: true });
  };
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [summary, setSummary] = useState<WsDashboardSummary | null>(null);
  const [tasks, setTasks] = useState<WsTask[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [workloads, setWorkloads] = useState<WsAssigneeWorkload[]>([]);
  const [kudos, setKudos] = useState<WsKudos[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [meetingOpen, setMeetingOpen] = useState(false);
  const [checkedIn, setCheckedIn] = useState<boolean | null>(null);
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkInError, setCheckInError] = useState('');

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<WsTask | null>(null);
  const [tTitle, setTTitle] = useState('');
  const [tDesc, setTDesc] = useState('');
  const [tStatus, setTStatus] = useState<WsTaskStatus>('TODO');
  const [tPriority, setTPriority] = useState<WsTaskPriority>('MEDIUM');
  const [tDueDate, setTDueDate] = useState('');
  const [tProjectId, setTProjectId] = useState('');
  const [tAssignedToId, setTAssignedToId] = useState('');
  const [tError, setTError] = useState('');
  const [tSaving, setTSaving] = useState(false);

  const [detailTask, setDetailTask] = useState<WsTask | null>(null);

  const projects: WsProjectProgress[] = summary?.projectProgress || [];

  async function loadWorkspace() {
    setLoading(true);
    setError('');
    setCheckInError('');
    try {
      const records = await api.myAttendance();
      const todayIst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(
        new Date()
      );
      const isCheckedInToday = records.some((r) => r.workDate === todayIst);
      setCheckedIn(isCheckedInToday);
      if (!isCheckedInToday) {
        setLoading(false);
        return;
      }

      const [summaryData, tasksData, teamsData, workloadData, kudosData] = await Promise.all([
        api.dashboardSummary(),
        api.listTasks(),
        canManage ? api.listTeams().catch(() => [] as Team[]) : Promise.resolve([] as Team[]),
        canManage ? api.workload().catch(() => [] as WsAssigneeWorkload[]) : Promise.resolve([] as WsAssigneeWorkload[]),
        !canManage ? api.kudosReceived().catch(() => [] as WsKudos[]) : Promise.resolve([] as WsKudos[]),
      ]);
      setSummary(summaryData);
      setTasks(tasksData);
      setTeams(teamsData);
      setWorkloads(workloadData);
      setKudos(kudosData);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setCheckedIn(false);
      } else {
        setError(err instanceof ApiError ? err.message : 'Failed to load WorkSphere workspace.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleCheckInAndOpen() {
    setCheckingIn(true);
    setCheckInError('');
    try {
      await api.checkIn();
      pushToast({ title: 'Checked in for today', variant: 'success' });
      await loadWorkspace();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        await loadWorkspace();
        return;
      }
      setCheckInError(
        err instanceof ApiError ? err.message : 'Unable to check in. Please try again.'
      );
    } finally {
      setCheckingIn(false);
    }
  }

  useEffect(() => {
    void loadWorkspace();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const boardTasks = useMemo(() => {
    const cutoff = new Date();
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - 7);
    return tasks.filter((t) => {
      if (t.status !== 'DONE' || !t.completedAt) return true;
      return new Date(`${t.completedAt}T00:00:00`) >= cutoff;
    });
  }, [tasks]);

  const nextTask = useMemo(() => pickNextTask(tasks), [tasks]);

  function getValidAssigneesForProject(projectIdStr: string) {
    const project = projects.find((p) => String(p.id) === projectIdStr);
    if (!project) return [];
    const team = teams.find((t) => t.id === project.teamId);
    const map = new Map<number, { id: number; name: string }>();
    if (team) {
      if (team.manager) {
        map.set(team.manager.id, { id: team.manager.id, name: team.manager.fullName });
      }
      for (const m of team.members || []) {
        map.set(m.id, { id: m.id, name: m.fullName });
      }
    }
    return Array.from(map.values());
  }

  function openCreateTask() {
    setEditingTask(null);
    setTTitle('');
    setTDesc('');
    setTStatus('TODO');
    setTPriority('MEDIUM');
    setTDueDate('');
    setTProjectId(projects[0] ? String(projects[0].id) : '');
    setTAssignedToId('');
    setTError('');
    setTaskModalOpen(true);
  }

  function openEditTask(task: WsTask) {
    if (!canManage) {
      setDetailTask(task);
      return;
    }
    setEditingTask(task);
    setTTitle(task.title);
    setTDesc(task.description || '');
    setTStatus(task.status);
    setTPriority(task.priority);
    setTDueDate(task.dueDate || '');
    setTProjectId(String(task.projectId));
    setTAssignedToId(task.assignedToId ? String(task.assignedToId) : '');
    setTError('');
    setTaskModalOpen(true);
  }

  async function handleStatusChange(taskId: number, nextStatus: WsTaskStatus, isUndo = false) {
    const previous = tasks;
    const prevTask = tasks.find((t) => t.id === taskId);
    const previousStatus = prevTask?.status;
    const todayIso = getLocalTodayIso();
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, status: nextStatus, completedAt: nextStatus === 'DONE' ? todayIso : null }
          : t
      )
    );
    try {
      const updated = await api.updateTaskStatus(taskId, nextStatus);
      pushToast({
        title: isUndo ? 'Status restored' : 'Task status updated',
        description: prevTask ? `"${prevTask.title}" → ${nextStatus.replace('_', ' ')}` : undefined,
        variant: 'success',
        onUndo:
          !isUndo && previousStatus && previousStatus !== nextStatus
            ? () => {
                void handleStatusChange(taskId, previousStatus, true);
              }
            : undefined,
      });
      if (detailTask?.id === taskId) setDetailTask(updated);
      const [summaryData, tasksData] = await Promise.all([api.dashboardSummary(), api.listTasks()]);
      setSummary(summaryData);
      setTasks(tasksData);
    } catch (err) {
      setTasks(previous);
      pushToast({
        title: 'Status update failed',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    }
  }

  async function handleSaveTask(e: FormEvent) {
    e.preventDefault();
    setTError('');
    if (!tTitle.trim()) {
      setTError('Task title is required.');
      return;
    }
    if (!tProjectId) {
      setTError('Please select a project.');
      return;
    }
    const todayIso = getLocalTodayIso();
    if (tDueDate && tDueDate < todayIso && tDueDate !== (editingTask?.dueDate || '')) {
      setTError('Due date cannot be in the past.');
      return;
    }
    setTSaving(true);
    try {
      const payload = {
        title: tTitle.trim(),
        description: tDesc.trim() || null,
        status: editingTask ? tStatus : ('TODO' as WsTaskStatus),
        priority: tPriority,
        dueDate: tDueDate || null,
        projectId: Number(tProjectId),
        assignedToId: tAssignedToId ? Number(tAssignedToId) : null,
      };
      if (editingTask) {
        await api.updateTask(editingTask.id, payload);
        pushToast({ title: 'Task updated', variant: 'success' });
      } else {
        await api.createTask(payload);
        pushToast({ title: 'Task created', variant: 'success' });
      }
      setTaskModalOpen(false);
      await loadWorkspace();
    } catch (err) {
      setTError(err instanceof ApiError ? err.message : 'Failed to save task.');
    } finally {
      setTSaving(false);
    }
  }

  async function handleDeleteTask() {
    if (!editingTask) return;
    if (!window.confirm(`Delete task "${editingTask.title}"?`)) return;
    try {
      await api.deleteTask(editingTask.id);
      pushToast({ title: 'Task deleted', variant: 'success' });
      setTaskModalOpen(false);
      await loadWorkspace();
    } catch (err) {
      setTError(err instanceof ApiError ? err.message : 'Failed to delete task.');
    }
  }

  const tabs: { id: WsTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'tasks', label: 'Kanban', icon: ClipboardList },
    { id: 'projects', label: 'Projects', icon: Folder },
    { id: 'history', label: 'History', icon: History },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
  ];

  const meetingMembers = useMemo(
    () =>
      workloads.map((w) => ({
        id: w.id,
        name: w.name,
        email: w.email,
        role: w.role,
        active: w.active,
      })),
    [workloads]
  );

  const assigneeOptions = getValidAssigneesForProject(tProjectId);
  const canEditStatusInModal = Boolean(
    editingTask && editingTask.assignedToId && editingTask.assignedToId === user?.id
  );

  if (checkedIn === null && loading) {
    return (
      <div className="ws-root flex items-center justify-center px-4">
        <div className="ws-card p-6 sm:p-8 text-center text-sm ws-muted">
          Checking today&apos;s attendance...
        </div>
      </div>
    );
  }

  if (checkedIn === false) {
    return (
      <div className="ws-root flex items-center justify-center px-4 py-10">
        <div className="ws-card w-full max-w-md p-6 sm:p-8 text-center space-y-5 shadow-lg ws-page-enter">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center mx-auto">
            <Clock className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-bold ws-text">Check-In Required</h1>
            <p className="text-sm ws-muted">
              You must check in for today before opening WorkSphere.
            </p>
          </div>
          {checkInError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/60 px-3 py-2 text-xs text-red-700 dark:text-red-200"
            >
              {checkInError}
            </div>
          )}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              disabled={checkingIn}
              onClick={() => void handleCheckInAndOpen()}
              className="ws-btn-primary flex-1 min-h-[42px] rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {checkingIn ? 'Checking in...' : 'Check In & Open WorkSphere'}
            </button>
            <Link
              to={dashboardPath()}
              className="min-h-[42px] inline-flex items-center justify-center rounded-lg border border-[var(--ws-border)] px-4 py-2 text-sm font-medium ws-text hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Back
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ws-root">
      <header className="sticky top-0 z-30 pt-2 bg-[var(--ws-surface)]/90 backdrop-blur-xl border-b border-[var(--ws-border)]">
        <div className="pb-2">
          <DynamicIslandShell
            leading={
              <div className="flex items-center gap-2 px-1">
                <span className="text-sm font-bold text-white tracking-tight">
                  Work<span className="text-[#2aa88c]">Sphere</span>
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/10 text-sky-300 border border-white/15">
                  {role}
                </span>
              </div>
            }
            actions={
              <>
                {serverStatus === 'waking' && (
                  <span
                    title="Connecting to backend server in background"
                    className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium bg-amber-950/70 text-amber-300 border border-amber-500/30"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                    Waking server
                  </span>
                )}
                <Link
                  to={dashboardPath()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-semibold text-white transition-colors shrink-0"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-[#2aa88c]" />
                  <span className="hidden sm:inline">ReadyNest</span>
                </Link>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => setMeetingOpen(true)}
                    className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer shrink-0"
                  >
                    <Presentation className="h-3.5 w-3.5 text-sky-400" />
                    <span>Meeting Mode</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
                  className="p-2 rounded-full border border-white/15 bg-white/10 hover:bg-white/20 text-slate-200 transition-colors cursor-pointer shrink-0"
                >
                  {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
                <span className="hidden md:inline-block text-xs font-medium text-slate-300 truncate max-w-[120px] pr-1">
                  {user?.fullName}
                </span>
              </>
            }
            trailingOutside={
              <button
                type="button"
                onClick={() => setMobileMenuOpen((o) => !o)}
                aria-label="Toggle WorkSphere menu"
                aria-expanded={mobileMenuOpen}
                className="md:hidden ml-2 h-11 w-11 inline-flex items-center justify-center rounded-full border border-white/15 bg-[#0a0a0a]/90 text-white backdrop-blur-2xl shadow-[0_10px_28px_rgba(0,0,0,0.32)] cursor-pointer"
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            }
          />
        </div>

        {/* Desktop horizontal tabs */}
        <nav className="hidden md:flex max-w-7xl mx-auto px-4 sm:px-6 items-center gap-1 pb-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap cursor-pointer ${
                  active
                    ? 'ws-btn-primary'
                    : 'ws-muted hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Mobile menu dropdown */}
        {mobileMenuOpen && (
          <nav
            aria-label="WorkSphere mobile navigation"
            className="md:hidden border-t border-[var(--ws-border)] bg-[var(--ws-surface)] px-3 py-2 space-y-1"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                    active
                      ? 'ws-btn-primary'
                      : 'ws-muted hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
            {canManage && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setMeetingOpen(true);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium ws-text hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Presentation className="h-4 w-4 shrink-0" />
                <span>Meeting Mode</span>
              </button>
            )}
          </nav>
        )}
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'projects' && <WsProjectsView />}
        {activeTab === 'history' && <WsHistoryView />}
        {activeTab === 'reports' && <WsReportsView />}

        {activeTab === 'tasks' && (
          <div className="space-y-5 ws-page-enter">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold ws-text">
                  {canManage ? 'Task Board' : 'My Tasks'}
                </h1>
                <p className="text-sm ws-muted mt-0.5">
                  Drag cards or use the dropdown to update tasks assigned to you.
                </p>
              </div>
              {canManage && (
                <button
                  type="button"
                  onClick={openCreateTask}
                  className="ws-btn-primary min-h-[40px] inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>New Task</span>
                </button>
              )}
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/60 px-4 py-3 text-sm text-red-700 dark:text-red-200">
                {error}
              </div>
            )}

            <WsKanbanBoard
              tasks={boardTasks}
              currentUserId={user?.id}
              onStatusChange={handleStatusChange}
              onSelectTask={openEditTask}
              showAssigneeFilter={canManage}
            />
          </div>
        )}

        {activeTab === 'overview' && (
          <div className="space-y-6 ws-page-enter">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold ws-text tracking-tight">
                  Welcome, {user?.fullName}
                </h1>
                <p className="text-sm ws-muted mt-1">
                  {isAdmin
                    ? 'Organization-wide projects, tasks, workload, and reporting.'
                    : isManager
                      ? 'Manage your team projects, tasks, workload, and standups.'
                      : 'Track your assigned tasks, next priority, and recognition.'}
                </p>
              </div>
              {canManage && (
                <button
                  type="button"
                  onClick={openCreateTask}
                  className="ws-btn-primary min-h-[40px] inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>New Task</span>
                </button>
              )}
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/60 px-4 py-3 text-sm text-red-700 dark:text-red-200">
                {error}
              </div>
            )}

            {loading ? (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="ws-card p-5 h-24 animate-pulse">
                      <div className="h-3 w-20 rounded bg-slate-200 dark:bg-slate-700 mb-3" />
                      <div className="h-7 w-12 rounded bg-slate-200 dark:bg-slate-700" />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {[0, 1].map((i) => (
                    <div key={i} className="ws-card p-5 h-44 animate-pulse">
                      <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-700 mb-4" />
                      <div className="h-24 w-full rounded-lg bg-slate-100 dark:bg-slate-800" />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {isAdmin ? (
                    <>
                      <WsStatCard label="Active Users" value={summary?.activeUsers ?? 0} icon={UsersRound} tone="slate" />
                      <WsStatCard label="Teams" value={summary?.totalTeams ?? 0} icon={UsersRound} tone="blue" />
                      <WsStatCard label="Open Tasks" value={summary?.openTasks ?? 0} icon={ClipboardList} tone="amber" />
                      <WsStatCard label="Completed" value={summary?.completedTasks ?? 0} icon={CheckCircle2} tone="green" />
                    </>
                  ) : isManager ? (
                    <>
                      <WsStatCard label="Projects" value={summary?.totalProjects ?? 0} icon={Folder} tone="slate" />
                      <WsStatCard label="Open Tasks" value={summary?.openTasks ?? 0} icon={ClipboardList} tone="blue" />
                      <WsStatCard label="Due Soon (7d)" value={summary?.dueSoonTasks ?? 0} icon={Clock} tone="amber" />
                      <WsStatCard label="Completed" value={summary?.completedTasks ?? 0} icon={CheckCircle2} tone="green" />
                    </>
                  ) : (
                    <>
                      <WsStatCard label="My Tasks" value={summary?.myTasks ?? tasks.length} icon={ClipboardList} tone="slate" />
                      <WsStatCard label="Open Tasks" value={summary?.openTasks ?? 0} icon={Clock} tone="blue" />
                      <WsStatCard label="Due Soon (7d)" value={summary?.dueSoonTasks ?? 0} icon={Clock} tone="amber" />
                      <WsStatCard label="Completed" value={summary?.completedTasks ?? 0} icon={CheckCircle2} tone="green" />
                    </>
                  )}
                </div>

                {!canManage && nextTask && (
                  <div className="ws-card p-5 flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                        <Sparkles className="h-3.5 w-3.5" />
                        Next Task
                      </p>
                      <h3 className="text-base font-bold ws-text truncate">{nextTask.task.title}</h3>
                      <p className="text-xs ws-muted">
                        {nextTask.task.projectName} • Reason: {nextTask.reason}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDetailTask(nextTask.task)}
                      className="ws-btn-primary min-h-[40px] rounded-lg text-xs font-medium px-4 py-2 cursor-pointer shrink-0"
                    >
                      Open Task
                    </button>
                  </div>
                )}

                <WsTaskDistributionCharts tasks={tasks} />

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <WsDueThisWeekList tasks={tasks} onSelectTask={openEditTask} />

                  {canManage ? (
                    <div className="ws-card p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold ws-text">Team Workload</h3>
                        <span className="text-xs ws-muted">{workloads.length} members</span>
                      </div>
                      {workloads.length === 0 ? (
                        <p className="text-xs ws-muted">No team members found yet.</p>
                      ) : (
                        <div className="ws-divide">
                          {workloads.slice(0, 8).map((w) => (
                            <div key={w.id} className="py-2.5 flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  aria-hidden="true"
                                  className="w-8 h-8 rounded-full bg-indigo-500/15 text-indigo-700 dark:bg-sky-400/20 dark:text-sky-300 text-xs font-bold inline-flex items-center justify-center shrink-0"
                                >
                                  {getInitials(w.name)}
                                </span>
                                <div className="min-w-0">
                                  <p className="text-sm font-medium ws-text truncate">{w.name}</p>
                                  <p className="text-xs ws-muted">
                                    {w.role} • {w.completedTasks} completed
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0 text-xs">
                                <span className="ws-raised px-2 py-0.5 rounded-full font-medium">
                                  {w.openTasks} open
                                </span>
                                {w.overdueTasks > 0 && (
                                  <span className="px-2 py-0.5 rounded-full font-medium bg-red-50 text-red-700 dark:bg-red-950/70 dark:text-red-300">
                                    {w.overdueTasks} overdue
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="ws-card p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold ws-text">Received Kudos</h3>
                        <Award className="h-4 w-4 text-amber-500" />
                      </div>
                      {kudos.length === 0 ? (
                        <p className="text-xs ws-muted">
                          No kudos received yet. Completed tasks can receive recognition from your manager.
                        </p>
                      ) : (
                        <div className="ws-divide">
                          {kudos.slice(0, 5).map((k) => (
                            <div key={k.id} className="py-2.5 space-y-1">
                              <p className="text-sm ws-text">&ldquo;{k.message}&rdquo;</p>
                              <p className="text-xs ws-muted">
                                From {k.senderName} • {k.taskTitle} ({k.projectName})
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </main>

      <WsMeetingMode
        open={meetingOpen}
        onClose={() => setMeetingOpen(false)}
        members={meetingMembers}
        tasks={tasks}
      />

      <WsModal
        open={taskModalOpen}
        title={editingTask ? 'Edit Task' : 'New Task'}
        onClose={() => setTaskModalOpen(false)}
      >
        <form onSubmit={handleSaveTask} className="space-y-4">
          {tError && (
            <div className="rounded-lg border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/60 px-3 py-2 text-sm text-red-700 dark:text-red-200">
              {tError}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium ws-text mb-1">Title</label>
            <input
              type="text"
              value={tTitle}
              onChange={(e) => setTTitle(e.target.value)}
              className="ws-input w-full min-h-[40px] rounded-lg px-3 py-2 text-sm"
              placeholder="e.g. Ship onboarding checklist"
            />
          </div>
          <div>
            <label className="block text-sm font-medium ws-text mb-1">Description</label>
            <textarea
              rows={3}
              value={tDesc}
              onChange={(e) => setTDesc(e.target.value)}
              className="ws-textarea w-full rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium ws-text mb-1">Project</label>
              <select
                value={tProjectId}
                onChange={(e) => {
                  setTProjectId(e.target.value);
                  setTAssignedToId('');
                }}
                className="ws-select w-full min-h-[40px] rounded-lg px-3 py-2 text-sm"
              >
                <option value="">Select project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium ws-text mb-1">Assignee</label>
              <select
                value={tAssignedToId}
                onChange={(e) => setTAssignedToId(e.target.value)}
                disabled={editingTask?.status === 'DONE'}
                className="ws-select w-full min-h-[40px] rounded-lg px-3 py-2 text-sm disabled:opacity-50"
              >
                <option value="">Unassigned</option>
                {assigneeOptions.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium ws-text mb-1">Priority</label>
              <select
                value={tPriority}
                onChange={(e) => setTPriority(e.target.value as WsTaskPriority)}
                className="ws-select w-full min-h-[40px] rounded-lg px-3 py-2 text-sm"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium ws-text mb-1">Status</label>
              <select
                value={tStatus}
                disabled={!canEditStatusInModal}
                onChange={(e) => setTStatus(e.target.value as WsTaskStatus)}
                className="ws-select w-full min-h-[40px] rounded-lg px-3 py-2 text-sm disabled:opacity-50"
              >
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="DONE">Done</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium ws-text mb-1">Due Date</label>
              <input
                type="date"
                value={tDueDate}
                disabled={editingTask?.status === 'DONE'}
                onChange={(e) => setTDueDate(e.target.value)}
                className="ws-input w-full min-h-[40px] rounded-lg px-3 py-2 text-sm disabled:opacity-50"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            {editingTask && editingTask.status !== 'DONE' ? (
              <button
                type="button"
                onClick={() => void handleDeleteTask()}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900/60 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTaskModalOpen(false)}
                className="min-h-[40px] rounded-lg border border-[var(--ws-border)] px-4 py-2 text-sm font-medium ws-muted cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={tSaving}
                className="ws-btn-primary min-h-[40px] rounded-lg disabled:opacity-60 px-4 py-2 text-sm font-medium cursor-pointer"
              >
                {tSaving ? 'Saving...' : editingTask ? 'Save Changes' : 'Create Task'}
              </button>
            </div>
          </div>
        </form>
      </WsModal>

      <WsModal
        open={Boolean(detailTask)}
        title={detailTask?.title || 'Task Details'}
        onClose={() => setDetailTask(null)}
      >
        {detailTask && (
          <div className="space-y-4 text-sm">
            <p className="text-xs ws-muted">
              {detailTask.projectName} • Priority: {detailTask.priority} • Due:{' '}
              {detailTask.dueDate || 'Not set'}
            </p>
            {detailTask.description && <p className="ws-text">{detailTask.description}</p>}
            {detailTask.assignedToId === user?.id && (
              <div className="pt-2 border-t border-[var(--ws-border)] flex items-center justify-between gap-3">
                <span className="text-xs font-medium ws-muted">Status</span>
                <select
                  value={detailTask.status}
                  onChange={(e) =>
                    void handleStatusChange(detailTask.id, e.target.value as WsTaskStatus)
                  }
                  className="ws-select min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium"
                >
                  <option value="TODO">To Do</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="DONE">Done</option>
                </select>
              </div>
            )}
          </div>
        )}
      </WsModal>
    </div>
  );
}

