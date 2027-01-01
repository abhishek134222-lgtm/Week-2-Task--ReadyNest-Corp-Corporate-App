import type { ProjectStatus, Role } from '../types';

export type WsTaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';
export type WsTaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export interface WsTask {
  id: number;
  title: string;
  description?: string | null;
  status: WsTaskStatus;
  priority: WsTaskPriority;
  dueDate?: string | null;
  completedAt?: string | null;
  projectId: number;
  projectName: string;
  teamId: number;
  assignedToId?: number | null;
  assignedToName?: string | null;
}

export interface WsTaskRequest {
  title: string;
  description?: string | null;
  status?: WsTaskStatus;
  priority: WsTaskPriority;
  dueDate?: string | null;
  projectId: number;
  assignedToId?: number | null;
}

export interface WsTaskHistoryResponse {
  content: WsTask[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  completed: number;
  onTime: number;
  late: number;
}

export interface WsKudos {
  id: number;
  taskId: number;
  taskTitle: string;
  projectName: string;
  senderId: number;
  senderName: string;
  recipientId: number;
  recipientName: string;
  message: string;
  createdAt: string;
}

export interface WsProjectProgress {
  id: number;
  name: string;
  description?: string | null;
  status: ProjectStatus;
  teamId: number;
  teamName: string;
  managerId?: number | null;
  managerName: string;
  dueDate?: string | null;
  totalTasks: number;
  completedTasks: number;
}

export interface WsDashboardSummary {
  totalUsers: number;
  activeUsers: number;
  totalTeams: number;
  totalProjects: number;
  openTasks: number;
  completedTasks: number;
  myTasks: number;
  dueSoonTasks: number;
  tasksByStatus: Record<WsTaskStatus, number>;
  tasksByPriority: Record<WsTaskPriority, number>;
  projectProgress: WsProjectProgress[];
}

export interface WsAssigneeWorkload {
  id: number;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  openTasks: number;
  overdueTasks: number;
  completedTasks: number;
}

export interface WsMemberSummary {
  id: number;
  name: string;
  email: string;
  role: Role;
  active: boolean;
}

