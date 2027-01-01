import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Calendar, Copy, Eye, Folder, Plus, Search, Trash2, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../lib/api';
import type { Project, ProjectStatus, Team } from '../../types';
import { createWorkSphereApi } from '../api';
import type { WsMemberSummary, WsProjectProgress, WsTask } from '../types';
import { getLocalTodayIso } from '../utils';
import { WsModal } from '../components/WsUi';

const STATUS_BADGES: Record<string, string> = {
  PLANNING: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  ACTIVE: 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
  COMPLETED: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  ON_HOLD: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
};

export function WsProjectsView() {
  const { user, token } = useAuth();
  const { pushToast } = useToast();
  const api = useMemo(() => createWorkSphereApi(token), [token]);
  const canManage = user?.role === 'ADMIN' || user?.role === 'MANAGER';

  const [projects, setProjects] = useState<WsProjectProgress[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [teamFilter, setTeamFilter] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<WsProjectProgress | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [teamId, setTeamId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('ACTIVE');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [detailProject, setDetailProject] = useState<WsProjectProgress | null>(null);
  const [detailTasks, setDetailTasks] = useState<WsTask[]>([]);
  const [detailMembers, setDetailMembers] = useState<WsMemberSummary[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  async function loadData() {
    setLoading(true);
    setError('');
    try {
      const [summary, teamsData] = await Promise.all([
        api.dashboardSummary(),
        canManage ? api.listTeams() : Promise.resolve([] as Team[]),
      ]);
      setProjects(summary.projectProgress || []);
      setTeams(
        user?.role === 'MANAGER'
          ? teamsData.filter((t) => t.manager?.id === user.id)
          : teamsData
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const teamOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of projects) {
      map.set(String(p.teamId), p.teamName);
    }
    return Array.from(map.entries());
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.teamName.toLowerCase().includes(q) &&
        !(p.description || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (teamFilter !== 'ALL' && String(p.teamId) !== teamFilter) return false;
      return true;
    });
  }, [projects, search, statusFilter, teamFilter]);

  function openCreate() {
    setEditing(null);
    setName('');
    setDescription('');
    setTeamId(teams[0] ? String(teams[0].id) : '');
    setDueDate('');
    setStatus('ACTIVE');
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(project: WsProjectProgress) {
    setEditing(project);
    setName(project.name);
    setDescription(project.description || '');
    setTeamId(String(project.teamId));
    setDueDate(project.dueDate || '');
    setStatus(project.status);
    setFormError('');
    setModalOpen(true);
  }

  async function openDetail(project: WsProjectProgress) {
    setDetailProject(project);
    setDetailTasks([]);
    setDetailMembers([]);
    setDetailLoading(true);
    try {
      const [tasksData, membersData] = await Promise.all([
        api.listTasks(project.id),
        api.projectMembers(project.id).catch(() => []),
      ]);
      setDetailTasks(tasksData);
      setDetailMembers(membersData);
    } catch (err) {
      pushToast({
        title: 'Failed to load details',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    if (!name.trim() || !teamId) {
      setFormError('Project name and team are required.');
      return;
    }
    const todayIso = getLocalTodayIso();
    if (dueDate && dueDate < todayIso && dueDate !== (editing?.dueDate || '')) {
      setFormError('Deadline cannot be in the past.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        status,
        teamId: Number(teamId),
        deadline: dueDate || null,
      };
      if (editing) {
        await api.updateProject(editing.id, payload);
        pushToast({ title: 'Project updated', variant: 'success' });
      } else {
        await api.createProject(payload);
        pushToast({ title: 'Project created', variant: 'success' });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(project: Project | WsProjectProgress) {
    if (!window.confirm(`Delete project "${project.name}"?`)) return;
    try {
      await api.deleteProject(project.id);
      pushToast({ title: 'Project deleted', variant: 'success' });
      if (detailProject?.id === project.id) setDetailProject(null);
      await loadData();
    } catch (err) {
      pushToast({
        title: 'Cannot delete project',
        description: err instanceof ApiError ? err.message : 'Failed to delete project.',
        variant: 'error',
      });
    }
  }

  return (
    <div className="space-y-6 ws-page-enter">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold ws-text">Projects</h1>
          <p className="text-sm ws-muted mt-0.5">
            Track project timelines, team ownership, task progress, and project stories.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="ws-btn-primary min-h-[40px] inline-flex items-center gap-2 rounded-lg text-sm font-medium px-4 py-2 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>New Project</span>
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/60 px-4 py-3 text-sm text-red-700 dark:text-red-200">
          {error}
        </div>
      )}

      <div className="ws-card p-3 flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:flex-1 sm:min-w-[180px]">
          <Search className="h-4 w-4 ws-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects..."
            className="ws-input w-full min-h-[40px] rounded-lg pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="ws-select w-full sm:w-auto min-h-[40px] rounded-lg px-3 py-2 text-xs font-medium"
        >
          <option value="ALL">All Statuses</option>
          <option value="PLANNING">Planning</option>
          <option value="ACTIVE">Active</option>
          <option value="ON_HOLD">On Hold</option>
          <option value="COMPLETED">Completed</option>
        </select>
        {teamOptions.length > 1 && (
          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            className="ws-select w-full sm:w-auto min-h-[40px] rounded-lg px-3 py-2 text-xs font-medium"
          >
            <option value="ALL">All Teams</option>
            {teamOptions.map(([id, tName]) => (
              <option key={id} value={id}>
                {tName}
              </option>
            ))}
          </select>
        )}
        {(search || statusFilter !== 'ALL' || teamFilter !== 'ALL') && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('ALL');
              setTeamFilter('ALL');
            }}
            className="min-h-[40px] inline-flex items-center gap-1 rounded-lg border border-[var(--ws-border)] px-3 py-2 text-xs font-medium ws-muted cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="ws-card p-5 space-y-3 animate-pulse">
              <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-700" />
              <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-slate-700" />
              <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 mt-4" />
              <div className="h-8 w-full rounded-lg bg-slate-100 dark:bg-slate-800 mt-3" />
            </div>
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="ws-card p-10 text-center space-y-2">
          <Folder className="h-8 w-8 ws-muted mx-auto" />
          <p className="text-sm font-semibold ws-text">No projects found</p>
          <p className="text-xs ws-muted">Create a project or adjust your filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredProjects.map((p) => {
            const pct = p.totalTasks > 0 ? Math.round((p.completedTasks / p.totalTasks) * 100) : 0;
            return (
              <div key={p.id} className="ws-card p-5 flex flex-col gap-3 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-semibold ws-text ws-wrap">{p.name}</h3>
                    <p className="text-xs ws-muted ws-wrap">
                      {p.teamName} • Manager: {p.managerName}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium shrink-0 ${
                      STATUS_BADGES[p.status] || STATUS_BADGES.ACTIVE
                    }`}
                  >
                    {p.status.replace('_', ' ')}
                  </span>
                </div>

                {p.description && <p className="text-xs ws-muted line-clamp-2">{p.description}</p>}

                <div>
                  <div className="flex justify-between text-xs ws-muted mb-1">
                    <span>
                      Tasks: {p.completedTasks}/{p.totalTasks}
                    </span>
                    <span>{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#26344B] dark:bg-blue-400 ws-bar-grow"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-auto pt-2 border-t border-[var(--ws-border)] flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-xs ws-muted">
                    <Calendar className="h-3.5 w-3.5" />
                    {p.dueDate || 'No deadline'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void openDetail(p)}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--ws-border)] px-2.5 py-1.5 text-xs font-medium ws-text hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Story</span>
                    </button>
                    {canManage && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="rounded-md border border-[var(--ws-border)] px-2.5 py-1.5 text-xs font-medium ws-text hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(p)}
                          aria-label={`Delete ${p.name}`}
                          className="rounded-md border border-red-200 dark:border-red-900/60 p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <WsModal
        open={modalOpen}
        title={editing ? 'Edit Project' : 'New Project'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/60 px-3 py-2 text-sm text-red-700 dark:text-red-200">
              {formError}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium ws-text mb-1">Project Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="ws-input w-full min-h-[40px] rounded-lg px-3 py-2 text-sm"
              placeholder="e.g. Client Onboarding"
            />
          </div>
          <div>
            <label className="block text-sm font-medium ws-text mb-1">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="ws-textarea w-full rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium ws-text mb-1">Team</label>
              <select
                value={teamId}
                onChange={(e) => setTeamId(e.target.value)}
                className="ws-select w-full min-h-[40px] rounded-lg px-3 py-2 text-sm"
              >
                <option value="">Select team</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.manager?.fullName || 'No manager'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium ws-text mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="ws-select w-full min-h-[40px] rounded-lg px-3 py-2 text-sm"
              >
                <option value="PLANNING">Planning</option>
                <option value="ACTIVE">Active</option>
                <option value="ON_HOLD">On Hold</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium ws-text mb-1">Deadline</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="ws-input w-full min-h-[40px] rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[40px] rounded-lg border border-[var(--ws-border)] px-4 py-2 text-sm font-medium ws-muted cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="ws-btn-primary min-h-[40px] rounded-lg disabled:opacity-60 px-4 py-2 text-sm font-medium cursor-pointer"
            >
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </form>
      </WsModal>

      <WsModal
        open={Boolean(detailProject)}
        title={detailProject?.name || 'Project Details'}
        onClose={() => setDetailProject(null)}
        maxWidth="max-w-2xl"
      >
        {detailProject && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs ws-muted">
                Team: <span className="font-medium ws-text">{detailProject.teamName}</span> •
                Manager: <span className="font-medium ws-text">{detailProject.managerName}</span>
              </p>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  STATUS_BADGES[detailProject.status] || STATUS_BADGES.ACTIVE
                }`}
              >
                {detailProject.status.replace('_', ' ')}
              </span>
            </div>

            {detailProject.description && <p className="ws-muted">{detailProject.description}</p>}

            {detailLoading ? (
              <p className="text-xs ws-muted">Loading project details...</p>
            ) : (
              <>
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider ws-muted mb-2">
                    Team Members ({detailMembers.length})
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {detailMembers.map((m) => (
                      <span
                        key={m.id}
                        className="ws-raised px-2.5 py-1 rounded-full text-xs font-medium"
                      >
                        {m.name} ({m.role})
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider ws-muted mb-2">
                    Project Tasks ({detailTasks.length})
                  </h4>
                  {detailTasks.length === 0 ? (
                    <p className="text-xs ws-muted">No visible tasks for this project yet.</p>
                  ) : (
                    <div className="rounded-lg border border-[var(--ws-border)] ws-divide max-h-56 overflow-y-auto">
                      {detailTasks.map((t) => (
                        <div key={t.id} className="p-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-medium ws-text truncate">{t.title}</p>
                            <p className="text-xs ws-muted truncate">
                              {t.assignedToName || 'Unassigned'} • Due {t.dueDate || 'Not set'}
                            </p>
                          </div>
                          <span className="ws-raised px-2 py-0.5 rounded-full text-xs font-medium shrink-0">
                            {t.status.replace('_', ' ')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {(() => {
                  const todayStr = getLocalTodayIso();
                  const completed = detailTasks.filter((t) => t.status === 'DONE').length;
                  const pending = detailTasks.filter((t) => t.status !== 'DONE').length;
                  const overdue = detailTasks.filter(
                    (t) => t.status !== 'DONE' && t.dueDate && t.dueDate < todayStr
                  ).length;
                  const story = [
                    `Project Story: ${detailProject.name}`,
                    `Team: ${detailProject.teamName} (Manager: ${detailProject.managerName})`,
                    `Status: ${detailProject.status.replace('_', ' ')}${
                      detailProject.dueDate ? ` | Due: ${detailProject.dueDate}` : ''
                    }`,
                    `Summary: ${completed} completed, ${pending} pending, ${overdue} overdue (${detailTasks.length} visible tasks).`,
                  ].join('\n');

                  return (
                    <div className="ws-raised rounded-lg p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wider ws-muted">
                          Project Story
                        </h4>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(story);
                              pushToast({ title: 'Project story copied', variant: 'success' });
                            } catch {
                              pushToast({ title: 'Unable to copy project story', variant: 'error' });
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--ws-border)] bg-[var(--ws-surface)] px-2.5 py-1 text-xs font-medium ws-text cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </button>
                      </div>
                      <pre className="whitespace-pre-wrap font-sans text-xs ws-muted leading-relaxed">
                        {story}
                      </pre>
                    </div>
                  );
                })()}
              </>
            )}
          </div>
        )}
      </WsModal>
    </div>
  );
}

