import { useMemo, useState, type DragEvent } from 'react';
import { AlertCircle, Calendar, CheckCircle2, Search, X } from 'lucide-react';
import type { WsTask, WsTaskStatus } from '../types';
import { formatShortDate, isTaskOverdue } from '../utils';

const COLUMNS: {
  key: WsTaskStatus;
  label: string;
  dotClass: string;
  containerClass: string;
  badgeClass: string;
}[] = [
  {
    key: 'TODO',
    label: 'To Do',
    dotClass: 'bg-slate-500',
    containerClass: 'bg-[#F8FAFC] border-slate-200 dark:bg-slate-900/60 dark:border-slate-800',
    badgeClass: 'bg-slate-200/70 text-slate-700 dark:bg-slate-700/80 dark:text-slate-200',
  },
  {
    key: 'IN_PROGRESS',
    label: 'In Progress',
    dotClass: 'bg-blue-600',
    containerClass: 'bg-[#F4F7FB] border-blue-100 dark:bg-slate-900/60 dark:border-slate-800',
    badgeClass: 'bg-blue-100/80 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300',
  },
  {
    key: 'DONE',
    label: 'Done',
    dotClass: 'bg-emerald-600',
    containerClass: 'bg-[#F3FAF6] border-emerald-100 dark:bg-slate-900/60 dark:border-slate-800',
    badgeClass: 'bg-emerald-100/80 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
  },
];

const PRIORITY_RANK: Record<string, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 };

function getInitials(name?: string | null): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : parts[0].slice(0, 2).toUpperCase();
}

export function WsKanbanBoard({
  tasks,
  currentUserId,
  onStatusChange,
  onSelectTask,
  canChangeStatus = true,
  showAssigneeFilter = false,
}: {
  tasks: WsTask[];
  currentUserId?: number;
  onStatusChange: (taskId: number, status: WsTaskStatus) => void;
  onSelectTask?: (task: WsTask) => void;
  canChangeStatus?: boolean;
  showAssigneeFilter?: boolean;
}) {
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [projectFilter, setProjectFilter] = useState('ALL');
  const [assigneeFilter, setAssigneeFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('dueDate');
  const [dragOverCol, setDragOverCol] = useState<WsTaskStatus | null>(null);

  const projectOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of tasks) {
      if (t.projectId && !map.has(String(t.projectId))) {
        map.set(String(t.projectId), t.projectName);
      }
    }
    return Array.from(map.entries());
  }, [tasks]);

  const assigneeOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of tasks) {
      if (t.assignedToId && !map.has(String(t.assignedToId))) {
        map.set(String(t.assignedToId), t.assignedToName || `User #${t.assignedToId}`);
      }
    }
    return Array.from(map.entries());
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks
      .filter((t) => {
        if (q && !t.title.toLowerCase().includes(q) && !t.projectName.toLowerCase().includes(q)) {
          return false;
        }
        if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
        if (projectFilter !== 'ALL' && String(t.projectId) !== projectFilter) return false;
        if (assigneeFilter === 'UNASSIGNED' && t.assignedToId) return false;
        if (
          assigneeFilter !== 'ALL' &&
          assigneeFilter !== 'UNASSIGNED' &&
          String(t.assignedToId) !== assigneeFilter
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'priority') {
          return (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9);
        }
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [tasks, search, priorityFilter, projectFilter, assigneeFilter, sortBy]);

  const hasFilters =
    search.trim() !== '' ||
    priorityFilter !== 'ALL' ||
    projectFilter !== 'ALL' ||
    assigneeFilter !== 'ALL' ||
    sortBy !== 'dueDate';

  function canUserMoveTask(task: WsTask) {
    return Boolean(canChangeStatus && task.assignedToId && currentUserId === task.assignedToId);
  }

  function handleDragStart(e: DragEvent, task: WsTask) {
    if (!canUserMoveTask(task)) return;
    e.dataTransfer.setData('text/plain', String(task.id));
  }

  function handleDrop(e: DragEvent, targetStatus: WsTaskStatus) {
    e.preventDefault();
    setDragOverCol(null);
    if (!canChangeStatus) return;
    const taskId = Number(e.dataTransfer.getData('text/plain'));
    if (!taskId) return;
    const task = tasks.find((t) => t.id === taskId);
    if (task && canUserMoveTask(task) && task.status !== targetStatus) {
      onStatusChange(taskId, targetStatus);
    }
  }

  return (
    <div className="space-y-4">
      <div className="ws-card p-3 flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:flex-1 sm:min-w-[180px]">
          <Search className="h-4 w-4 ws-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="Search tasks"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="ws-input w-full min-h-[40px] rounded-lg pl-9 pr-3 py-2 text-sm"
          />
        </div>

        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="ws-select w-full sm:w-auto min-h-[40px] rounded-lg px-3 py-2 text-xs font-medium"
        >
          <option value="ALL">All Priorities</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>

        {projectOptions.length > 1 && (
          <select
            aria-label="Filter by project"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="ws-select w-full sm:w-auto min-h-[40px] rounded-lg px-3 py-2 text-xs font-medium"
          >
            <option value="ALL">All Projects</option>
            {projectOptions.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        )}

        {showAssigneeFilter && (
          <select
            aria-label="Filter by assignee"
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="ws-select w-full sm:w-auto min-h-[40px] rounded-lg px-3 py-2 text-xs font-medium"
          >
            <option value="ALL">All Assignees</option>
            <option value="UNASSIGNED">Unassigned</option>
            {assigneeOptions.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        )}

        <select
          aria-label="Sort tasks"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="ws-select w-full sm:w-auto min-h-[40px] rounded-lg px-3 py-2 text-xs font-medium"
        >
          <option value="dueDate">Sort: Due Date</option>
          <option value="priority">Sort: Priority</option>
          <option value="title">Sort: Title</option>
        </select>

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setPriorityFilter('ALL');
              setProjectFilter('ALL');
              setAssigneeFilter('ALL');
              setSortBy('dueDate');
            }}
            className="min-h-[40px] inline-flex items-center gap-1 rounded-lg border border-[var(--ws-border)] px-3 py-2 text-xs font-medium ws-muted hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        {COLUMNS.map((col) => {
          const colTasks = filteredTasks.filter((t) => t.status === col.key);
          const totalColCount = tasks.filter((t) => t.status === col.key).length;
          return (
            <div
              key={col.key}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverCol !== col.key) setDragOverCol(col.key);
              }}
              onDragLeave={() => {
                if (dragOverCol === col.key) setDragOverCol(null);
              }}
              onDrop={(e) => handleDrop(e, col.key)}
              className={`rounded-xl border p-3.5 sm:p-4 flex flex-col gap-3 transition-[border-color,box-shadow,background-color] duration-150 ${col.containerClass} ${
                dragOverCol === col.key
                  ? 'ring-2 ring-indigo-500/60 border-indigo-400 dark:border-sky-400'
                  : ''
              }`}
            >
              <div className="flex items-center justify-between px-1 pb-1">
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${col.dotClass}`} />
                  <h4 className="text-sm font-semibold ws-text">{col.label}</h4>
                </div>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${col.badgeClass}`}>
                  {colTasks.length !== totalColCount
                    ? `${colTasks.length}/${totalColCount}`
                    : colTasks.length}
                </span>
              </div>

              {colTasks.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 py-8 px-4 text-center text-xs ws-muted">
                  No tasks in {col.label}
                </div>
              ) : (
                colTasks.map((task) => {
                  const isAssignee = canUserMoveTask(task);
                  const overdue = isTaskOverdue(task);
                  return (
                    <div
                      key={task.id}
                      draggable={isAssignee}
                      onDragStart={(e) => handleDragStart(e, task)}
                      onClick={() => onSelectTask?.(task)}
                      className={`ws-card p-4 shadow-xs transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:shadow-sm cursor-pointer ${
                        overdue ? 'border-red-300 dark:border-red-700/80 ring-1 ring-red-100 dark:ring-red-900/40' : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
                        <h5 className="text-sm font-semibold ws-text leading-snug ws-wrap">{task.title}</h5>
                        {overdue && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-50 text-red-700 dark:bg-red-950/70 dark:text-red-300 shrink-0">
                            <AlertCircle className="h-3 w-3" />
                            Overdue
                          </span>
                        )}
                      </div>
                      <p className="text-xs ws-muted ws-wrap mb-3">{task.projectName}</p>

                      <div className="flex items-center justify-between gap-2 text-xs ws-muted pt-1">
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          {task.assignedToName && (
                            <span
                              aria-hidden="true"
                              className="w-5 h-5 rounded-full bg-indigo-500/15 text-indigo-700 dark:bg-sky-400/20 dark:text-sky-300 text-[10px] font-bold inline-flex items-center justify-center shrink-0"
                            >
                              {getInitials(task.assignedToName)}
                            </span>
                          )}
                          <span className="truncate">{task.assignedToName || 'Unassigned'}</span>
                        </span>
                        {task.status === 'DONE' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-medium shrink-0">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {formatShortDate(task.completedAt || task.dueDate)}
                          </span>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 shrink-0 ${
                              overdue ? 'text-red-600 dark:text-red-400 font-medium' : ''
                            }`}
                          >
                            <Calendar className="h-3.5 w-3.5" />
                            {formatShortDate(task.dueDate)}
                          </span>
                        )}
                      </div>

                      {canChangeStatus && (
                        <div
                          className="mt-3 pt-2.5 border-t border-[var(--ws-border)] space-y-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium ws-muted uppercase tracking-wide">
                              {task.priority}
                            </span>
                            <select
                              aria-label={`Change status for ${task.title}`}
                              value={task.status}
                              disabled={!isAssignee}
                              title={
                                isAssignee
                                  ? 'Update task status'
                                  : task.assignedToId
                                    ? 'Only the assigned user can change status'
                                    : 'Unassigned tasks cannot change status'
                              }
                              onChange={(e) =>
                                onStatusChange(task.id, e.target.value as WsTaskStatus)
                              }
                              className="ws-select min-h-[34px] text-xs rounded-md px-2.5 py-1 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <option value="TODO">To Do</option>
                              <option value="IN_PROGRESS">In Progress</option>
                              <option value="DONE">Done</option>
                            </select>
                          </div>
                          {!isAssignee && (
                            <p className="text-[11px] ws-muted">
                              {task.assignedToId
                                ? `Only ${task.assignedToName} can change status.`
                                : 'Assign this task to change its status.'}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

