import { apiFetch } from '../lib/api';
import type { AttendanceRecord, Project, ProjectStatus, Team } from '../types';
import type {
  WsAssigneeWorkload,
  WsDashboardSummary,
  WsKudos,
  WsMemberSummary,
  WsTask,
  WsTaskHistoryResponse,
  WsTaskRequest,
  WsTaskStatus,
} from './types';

export function createWorkSphereApi(token: string | null) {
  return {
    dashboardSummary: () =>
      apiFetch<WsDashboardSummary>('/api/worksphere/dashboard/summary', { token }),
    workload: () => apiFetch<WsAssigneeWorkload[]>('/api/worksphere/workload', { token }),
    assignees: () => apiFetch<WsMemberSummary[]>('/api/worksphere/assignees', { token }),
    projectMembers: (projectId: number) =>
      apiFetch<WsMemberSummary[]>(`/api/worksphere/projects/${projectId}/members`, { token }),

    myAttendance: () => apiFetch<AttendanceRecord[]>('/api/attendance/me', { token }),
    checkIn: (notes?: string) =>
      apiFetch<AttendanceRecord>('/api/attendance/check-in', {
        method: 'POST',
        token,
        body: JSON.stringify(notes ? { notes } : {}),
      }),

    listTeams: () => apiFetch<Team[]>('/api/teams', { token }),
    listProjects: () => apiFetch<Project[]>('/api/projects', { token }),
    createProject: (payload: {
      name: string;
      description?: string | null;
      status: ProjectStatus;
      teamId: number;
      deadline?: string | null;
    }) =>
      apiFetch<Project>('/api/projects', {
        method: 'POST',
        token,
        body: JSON.stringify(payload),
      }),
    updateProject: (
      id: number,
      payload: {
        name: string;
        description?: string | null;
        status: ProjectStatus;
        teamId: number;
        deadline?: string | null;
      }
    ) =>
      apiFetch<Project>(`/api/projects/${id}`, {
        method: 'PUT',
        token,
        body: JSON.stringify(payload),
      }),
    deleteProject: (id: number) =>
      apiFetch<void>(`/api/projects/${id}`, { method: 'DELETE', token }),

    listTasks: (projectId?: number) => {
      const qs = projectId ? `?projectId=${projectId}` : '';
      return apiFetch<WsTask[]>(`/api/worksphere/tasks${qs}`, { token });
    },
    taskHistory: (params: {
      page?: number;
      size?: number;
      search?: string;
      projectId?: string;
      assigneeId?: string;
      from?: string;
      to?: string;
    }) => {
      const sp = new URLSearchParams();
      if (params.page !== undefined) sp.set('page', String(params.page));
      if (params.size !== undefined) sp.set('size', String(params.size));
      if (params.search) sp.set('search', params.search);
      if (params.projectId) sp.set('projectId', params.projectId);
      if (params.assigneeId) sp.set('assigneeId', params.assigneeId);
      if (params.from) sp.set('from', params.from);
      if (params.to) sp.set('to', params.to);
      return apiFetch<WsTaskHistoryResponse>(`/api/worksphere/tasks/history?${sp.toString()}`, {
        token,
      });
    },
    createTask: (payload: WsTaskRequest) =>
      apiFetch<WsTask>('/api/worksphere/tasks', {
        method: 'POST',
        token,
        body: JSON.stringify(payload),
      }),
    updateTask: (id: number, payload: WsTaskRequest) =>
      apiFetch<WsTask>(`/api/worksphere/tasks/${id}`, {
        method: 'PUT',
        token,
        body: JSON.stringify(payload),
      }),
    updateTaskStatus: (id: number, status: WsTaskStatus) =>
      apiFetch<WsTask>(`/api/worksphere/tasks/${id}/status`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status }),
      }),
    deleteTask: (id: number) =>
      apiFetch<void>(`/api/worksphere/tasks/${id}`, { method: 'DELETE', token }),

    kudosReceived: () => apiFetch<WsKudos[]>('/api/worksphere/kudos/received', { token }),
    kudosSent: () => apiFetch<WsKudos[]>('/api/worksphere/kudos/sent', { token }),
    sendKudos: (taskId: number, message: string) =>
      apiFetch<WsKudos>('/api/worksphere/kudos', {
        method: 'POST',
        token,
        body: JSON.stringify({ taskId, message }),
      }),
  };
}

