import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { FolderKanban, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiFetch, ApiError } from '../../lib/api';
import type { Project, ProjectStatus, Team, User } from '../../types';
import {
  HoldToConfirmButton,
  ProgressButton,
  SkeletonBlock,
  StaggerItem,
  StaggerList,
} from '../motion/MotionPrimitives';

export function TeamsProjectsTab() {
  const { user, token } = useAuth();
  const { pushToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [teams, setTeams] = useState<Team[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);

  const [teamName, setTeamName] = useState('');
  const [teamDesc, setTeamDesc] = useState('');
  const [managerId, setManagerId] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<number[]>([]);
  const [teamBusy, setTeamBusy] = useState(false);

  const [projName, setProjName] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projTeamId, setProjTeamId] = useState('');
  const [projStatus, setProjStatus] = useState<ProjectStatus>('ACTIVE');
  const [projDeadline, setProjDeadline] = useState('');
  const [projBusy, setProjBusy] = useState(false);

  const isAdmin = user?.role === 'ADMIN';
  const isManagerOrAdmin = isAdmin || user?.role === 'MANAGER';

  const loadData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [tList, pList] = await Promise.all([
        apiFetch<Team[]>('/api/teams', { token }),
        apiFetch<Project[]>('/api/projects', { token }),
      ]);
      setTeams(tList);
      setProjects(pList);
      if (tList.length > 0 && !projTeamId) {
        setProjTeamId(String(tList[0].id));
      }
      if (isManagerOrAdmin) {
        const uList = await apiFetch<User[]>('/api/users', { token });
        setAllUsers(uList.filter((u) => u.active && u.status === 'ACTIVE'));
      }
    } catch (err) {
      pushToast({
        title: 'Could not load teams/projects',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [token, isManagerOrAdmin, projTeamId, pushToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreateTeam = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setTeamBusy(true);
    try {
      await apiFetch('/api/teams', {
        method: 'POST',
        token,
        body: JSON.stringify({
          name: teamName,
          description: teamDesc || undefined,
          managerId: managerId ? Number(managerId) : null,
          memberIds: selectedMembers,
        }),
      });
      setTeamName('');
      setTeamDesc('');
      setSelectedMembers([]);
      pushToast({ title: 'Team created', variant: 'success' });
      await loadData();
    } catch (err) {
      pushToast({
        title: 'Create team failed',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setTeamBusy(false);
    }
  };

  const handleDeleteTeam = async (id: number) => {
    if (!token) return;
    try {
      await apiFetch(`/api/teams/${id}`, { method: 'DELETE', token });
      pushToast({ title: 'Team deleted', variant: 'info' });
      await loadData();
    } catch (err) {
      pushToast({
        title: 'Delete team failed',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleCreateProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !projTeamId) return;
    setProjBusy(true);
    try {
      await apiFetch('/api/projects', {
        method: 'POST',
        token,
        body: JSON.stringify({
          name: projName,
          description: projDesc || undefined,
          teamId: Number(projTeamId),
          status: projStatus,
          deadline: projDeadline || null,
        }),
      });
      setProjName('');
      setProjDesc('');
      setProjDeadline('');
      pushToast({ title: 'Project created', variant: 'success' });
      await loadData();
    } catch (err) {
      pushToast({
        title: 'Create project failed',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setProjBusy(false);
    }
  };

  const handleDeleteProject = async (id: number) => {
    if (!token) return;
    try {
      await apiFetch(`/api/projects/${id}`, { method: 'DELETE', token });
      pushToast({ title: 'Project deleted', variant: 'info' });
      await loadData();
    } catch (err) {
      pushToast({
        title: 'Delete project failed',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <SkeletonBlock className="h-36 w-full" />
        <SkeletonBlock className="h-36 w-full" />
      </div>
    );
  }

  const managedTeams = isAdmin
    ? teams
    : teams.filter((t) => t.manager?.id === user?.id);

  return (
    <div className="space-y-8">
      {/* Teams */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Users className="w-5 h-5 text-indigo-600 dark:text-sky-400" />
          <span>Teams ({teams.length})</span>
        </h2>

        {isAdmin && (
          <form
            onSubmit={handleCreateTeam}
            className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 p-5 space-y-3"
          >
            <h3 className="text-sm font-bold">Create New Team</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                minLength={2}
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="Team name"
                className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
              <select
                value={managerId}
                onChange={(e) => setManagerId(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                <option value="">No manager assigned</option>
                {allUsers
                  .filter((u) => u.role === 'MANAGER' || u.role === 'ADMIN')
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.fullName} ({u.role})
                    </option>
                  ))}
              </select>
              <input
                type="text"
                value={teamDesc}
                onChange={(e) => setTeamDesc(e.target.value)}
                placeholder="Description (optional)"
                className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>

            {allUsers.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {allUsers.map((u) => {
                  const checked = selectedMembers.includes(u.id);
                  return (
                    <label
                      key={u.id}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs cursor-pointer border ${
                        checked
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'border-slate-300 dark:border-white/15'
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={checked}
                        onChange={() =>
                          setSelectedMembers((prev) =>
                            checked ? prev.filter((id) => id !== u.id) : [...prev, u.id]
                          )
                        }
                      />
                      <span>{u.fullName}</span>
                    </label>
                  );
                })}
              </div>
            )}

            <ProgressButton
              type="submit"
              loading={teamBusy}
              className="rounded-xl px-4 py-2 text-sm font-semibold bg-indigo-600 text-white"
            >
              Create Team
            </ProgressButton>
          </form>
        )}

        <StaggerList className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {teams.map((t) => (
            <StaggerItem key={t.id}>
              <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-base">{t.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Manager: {t.manager ? t.manager.fullName : 'Unassigned'}
                    </p>
                  </div>
                  {isAdmin && (
                    <HoldToConfirmButton
                      label="Delete team"
                      onConfirm={() => handleDeleteTeam(t.id)}
                    />
                  )}
                </div>
                {t.description && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">{t.description}</p>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {t.members.length === 0 ? (
                    <span className="text-xs text-slate-400">No members yet</span>
                  ) : (
                    t.members.map((m) => (
                      <span
                        key={m.id}
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-medium bg-slate-100 dark:bg-white/10"
                      >
                        {m.fullName}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerList>
      </section>

      {/* Projects */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <FolderKanban className="w-5 h-5 text-indigo-600 dark:text-sky-400" />
          <span>Projects ({projects.length})</span>
        </h2>

        {isManagerOrAdmin && managedTeams.length > 0 && (
          <form
            onSubmit={handleCreateProject}
            className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 p-5 space-y-3"
          >
            <h3 className="text-sm font-bold">Create Project</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                required
                minLength={2}
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                placeholder="Project name"
                className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
              <select
                required
                value={projTeamId}
                onChange={(e) => setProjTeamId(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {managedTeams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <select
                value={projStatus}
                onChange={(e) => setProjStatus(e.target.value as ProjectStatus)}
                className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                <option value="PLANNING">Planning</option>
                <option value="ACTIVE">Active</option>
                <option value="ON_HOLD">On Hold</option>
                <option value="COMPLETED">Completed</option>
              </select>
              <input
                type="date"
                value={projDeadline}
                onChange={(e) => setProjDeadline(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
            <input
              type="text"
              value={projDesc}
              onChange={(e) => setProjDesc(e.target.value)}
              placeholder="Project description (optional)"
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <ProgressButton
              type="submit"
              loading={projBusy}
              className="rounded-xl px-4 py-2 text-sm font-semibold bg-indigo-600 text-white"
            >
              Create Project
            </ProgressButton>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((p) => {
            const canDelete =
              isAdmin || managedTeams.some((t) => t.id === p.teamId);
            return (
              <div
                key={p.id}
                className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 p-5 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-base">{p.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Team: {p.teamName} &bull; {p.status}
                      {p.deadline ? ` &bull; Due ${p.deadline}` : ''}
                    </p>
                  </div>
                  {canDelete && (
                    <HoldToConfirmButton
                      label="Delete"
                      onConfirm={() => handleDeleteProject(p.id)}
                    />
                  )}
                </div>
                {p.description && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">{p.description}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
