import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, Pencil, UserCheck, X as XIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiFetch, ApiError } from '../../lib/api';
import type { ProfileChangeRequest, Role, User } from '../../types';
import {
  GlassModal,
  HoldToConfirmButton,
  OriginSelect,
  ProgressButton,
  SkeletonBlock,
  SquashToggle,
} from '../motion/MotionPrimitives';

export function UsersTab() {
  const { user: currentUser, token } = useAuth();
  const { pushToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<User[]>([]);
  const [requests, setRequests] = useState<ProfileChangeRequest[]>([]);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('EMPLOYEE');
  const [department, setDepartment] = useState('');
  const [customDeptMode, setCustomDeptMode] = useState(false);
  const [creating, setCreating] = useState(false);

  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editName, setEditName] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editDept, setEditDept] = useState('');
  const [editCustomDeptMode, setEditCustomDeptMode] = useState(false);
  const [editSaving, setEditSaving] = useState(false);

  const existingDepartments = useMemo(() => {
    const set = new Set<string>();
    for (const u of users) {
      const d = u.department?.trim();
      if (d) set.add(d);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [users]);

  const [resetPasswords, setResetPasswords] = useState<Record<number, string>>({});

  const isAdmin = currentUser?.role === 'ADMIN';

  const loadUsers = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await apiFetch<User[]>('/api/users', { token });
      setUsers(data);
      if (isAdmin) {
        const reqs = await apiFetch<ProfileChangeRequest[]>('/api/profile-requests', { token });
        setRequests(reqs);
      }
    } catch (err) {
      pushToast({
        title: 'Failed to load users',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [token, isAdmin, pushToast]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setCreating(true);
    try {
      await apiFetch('/api/users', {
        method: 'POST',
        token,
        body: JSON.stringify({
          fullName,
          email,
          password,
          role,
          department: department || undefined,
        }),
      });
      setFullName('');
      setEmail('');
      setPassword('');
      setDepartment('');
      setCustomDeptMode(false);
      pushToast({ title: 'User created', variant: 'success' });
      await loadUsers();
    } catch (err) {
      pushToast({
        title: 'Create user failed',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (u: User) => {
    setEditingUser(u);
    setEditName(u.fullName);
    setEditTitle(u.jobTitle ?? '');
    setEditDept(u.department ?? '');
    setEditCustomDeptMode(false);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !editingUser) return;
    setEditSaving(true);
    try {
      await apiFetch(`/api/users/${editingUser.id}`, {
        method: 'PUT',
        token,
        body: JSON.stringify({
          fullName: editName,
          jobTitle: editTitle || undefined,
          department: editDept || undefined,
        }),
      });
      pushToast({ title: 'User details updated', variant: 'success' });
      setEditingUser(null);
      await loadUsers();
    } catch (err) {
      pushToast({
        title: 'Update failed',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setEditSaving(false);
    }
  };

  const handleDecideRequest = async (
    req: ProfileChangeRequest,
    status: 'APPROVED' | 'REJECTED'
  ) => {
    if (!token) return;
    const newPassword = resetPasswords[req.id];
    try {
      await apiFetch(`/api/profile-requests/${req.id}/decide`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({
          status,
          newPassword:
            status === 'APPROVED' && req.requestType === 'PASSWORD_RESET'
              ? newPassword
              : undefined,
        }),
      });
      pushToast({ title: `Request ${status.toLowerCase()}`, variant: 'success' });
      await loadUsers();
    } catch (err) {
      pushToast({
        title: 'Action failed',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleApprove = async (id: number) => {
    if (!token) return;
    try {
      await apiFetch(`/api/users/${id}/approve`, { method: 'PATCH', token });
      pushToast({ title: 'Account approved', variant: 'success' });
      await loadUsers();
    } catch (err) {
      pushToast({
        title: 'Approve failed',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleReject = async (id: number) => {
    if (!token) return;
    try {
      await apiFetch(`/api/users/${id}/reject`, { method: 'PATCH', token });
      pushToast({ title: 'Account rejected', variant: 'info' });
      await loadUsers();
    } catch (err) {
      pushToast({
        title: 'Reject failed',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleToggleActive = async (u: User) => {
    if (!token) return;
    try {
      await apiFetch(`/api/users/${u.id}/active`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ active: !u.active }),
      });
      pushToast({ title: `User ${!u.active ? 'activated' : 'deactivated'}`, variant: 'info' });
      await loadUsers();
    } catch (err) {
      pushToast({
        title: 'Update failed',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleDelete = async (id: number) => {
    if (!token) return;
    try {
      await apiFetch(`/api/users/${id}`, { method: 'DELETE', token });
      pushToast({ title: 'User deleted', variant: 'info' });
      await loadUsers();
    } catch (err) {
      pushToast({
        title: 'Delete failed',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  if (loading) {
    return <SkeletonBlock className="h-56 w-full" />;
  }

  const pending = users.filter((u) => u.status === 'PENDING');
  const pendingRequests = requests.filter((r) => r.status === 'PENDING');

  return (
    <div className="space-y-6">
      {pending.length > 0 && (
        <div className="rounded-3xl border border-amber-300/70 dark:border-amber-500/30 bg-amber-50/80 dark:bg-amber-950/30 p-5 space-y-3">
          <h2 className="text-base font-bold flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-amber-600" />
            <span>Pending Account Approvals ({pending.length})</span>
          </h2>
          <div className="space-y-2">
            {pending.map((u) => (
              <div
                key={u.id}
                className="rounded-2xl bg-white/90 dark:bg-slate-900/90 p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="text-xs">
                  <p className="font-bold">{u.fullName}</p>
                  <p className="text-slate-500">{u.email} &bull; {u.role}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleApprove(u.id)}
                    className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReject(u.id)}
                    className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold bg-rose-600 text-white"
                  >
                    <XIcon className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {isAdmin && pendingRequests.length > 0 && (
        <div className="rounded-3xl border border-indigo-200/80 dark:border-sky-400/25 bg-indigo-50/70 dark:bg-sky-950/30 p-5 space-y-3">
          <h2 className="text-base font-bold">
            Profile &amp; Password Requests ({pendingRequests.length})
          </h2>
          <div className="space-y-2.5">
            {pendingRequests.map((r) => (
              <div
                key={r.id}
                className="rounded-2xl bg-white/90 dark:bg-slate-900/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="text-xs space-y-1">
                  <p className="font-bold">
                    {r.userName} ({r.userEmail}) &bull; {r.requestType.replace('_', ' ')}
                  </p>
                  {r.requestType === 'DETAILS_UPDATE' && (
                    <p className="text-slate-600 dark:text-slate-300">
                      Requested: {r.requestedFullName || '—'} / {r.requestedJobTitle || '—'} /{' '}
                      {r.requestedDepartment || '—'}
                    </p>
                  )}
                  <p className="text-slate-500">Reason: {r.reason}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {r.requestType === 'PASSWORD_RESET' && (
                    <input
                      type="password"
                      minLength={8}
                      value={resetPasswords[r.id] || ''}
                      onChange={(e) =>
                        setResetPasswords((prev) => ({ ...prev, [r.id]: e.target.value }))
                      }
                      placeholder="New password (min 8)"
                      className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => handleDecideRequest(r, 'APPROVED')}
                    className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecideRequest(r, 'REJECTED')}
                    className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold bg-rose-600 text-white"
                  >
                    <XIcon className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {isAdmin && (
        <form
          onSubmit={handleCreateUser}
          className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 p-5 space-y-3"
        >
          <h2 className="text-base font-bold">Create User (Admin)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <input
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full name"
              className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 8)"
              className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <OriginSelect<Role>
              ariaLabel="User role"
              value={role}
              onChange={setRole}
              options={[
                { value: 'EMPLOYEE', label: 'Employee' },
                { value: 'MANAGER', label: 'Manager' },
                { value: 'ADMIN', label: 'Admin' },
              ]}
            />
            {existingDepartments.length > 0 && !customDeptMode ? (
              <OriginSelect
                ariaLabel="Department"
                value={department}
                onChange={(val) => {
                  if (val === '__custom__') {
                    setDepartment('');
                    setCustomDeptMode(true);
                  } else {
                    setDepartment(val);
                  }
                }}
                options={[
                  { value: '', label: 'Department (optional)' },
                  ...existingDepartments.map((d) => ({ value: d, label: d })),
                  { value: '__custom__', label: '+ New department...' },
                ]}
              />
            ) : (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Department"
                  className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
                {existingDepartments.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomDeptMode(false);
                      setDepartment('');
                    }}
                    className="shrink-0 rounded-xl border border-slate-300 dark:border-white/15 px-2.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10"
                  >
                    List
                  </button>
                )}
              </div>
            )}
          </div>
          <ProgressButton
            type="submit"
            loading={creating}
            className="rounded-xl px-4 py-2 text-sm font-semibold bg-indigo-600 text-white"
          >
            Create User
          </ProgressButton>
        </form>
      )}

      <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 p-5 overflow-x-auto">
        <h2 className="text-base font-bold mb-3">Directory ({users.length})</h2>
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="text-slate-500 border-b border-slate-200 dark:border-white/10">
            <tr>
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">Email</th>
              <th className="py-2 pr-4">Role</th>
              <th className="py-2 pr-4">Status</th>
              {isAdmin && <th className="py-2 pr-4">Active</th>}
              {isAdmin && <th className="py-2">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/5">
            {users.map((u) => {
              const isSelf = u.id === currentUser?.id;
              const isOtherAdmin = u.role === 'ADMIN' && !isSelf;
              return (
                <tr key={u.id}>
                  <td className="py-2.5 pr-4 font-semibold">{u.fullName}</td>
                  <td className="py-2.5 pr-4">{u.email}</td>
                  <td className="py-2.5 pr-4">{u.role}</td>
                  <td className="py-2.5 pr-4">{u.status}</td>
                  {isAdmin && (
                    <td className="py-2.5 pr-4">
                      {!isSelf && !isOtherAdmin ? (
                        <SquashToggle
                          checked={u.active}
                          label={`Toggle ${u.fullName} active`}
                          onChange={() => handleToggleActive(u)}
                        />
                      ) : (
                        <span className="text-xs text-slate-400">
                          {isSelf ? 'Self' : 'Protected'}
                        </span>
                      )}
                    </td>
                  )}
                  {isAdmin && (
                    <td className="py-2.5 flex items-center gap-2">
                      {!isOtherAdmin && (
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/10"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                      )}
                      {!isSelf && !isOtherAdmin && (
                        <HoldToConfirmButton
                          label="Delete"
                          onConfirm={() => handleDelete(u.id)}
                        />
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <GlassModal
        open={editingUser !== null}
        onClose={() => setEditingUser(null)}
        title={editingUser ? `Edit ${editingUser.fullName}` : 'Edit User'}
      >
        <form onSubmit={handleSaveEdit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Full Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Job Title</label>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Department</label>
            {existingDepartments.length > 0 && !editCustomDeptMode ? (
              <OriginSelect
                ariaLabel="Edit department"
                value={existingDepartments.includes(editDept) ? editDept : ''}
                onChange={(val) => {
                  if (val === '__custom__') {
                    setEditDept('');
                    setEditCustomDeptMode(true);
                  } else {
                    setEditDept(val);
                  }
                }}
                options={[
                  { value: '', label: 'No department' },
                  ...existingDepartments.map((d) => ({ value: d, label: d })),
                  { value: '__custom__', label: '+ New department...' },
                ]}
              />
            ) : (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={editDept}
                  onChange={(e) => setEditDept(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
                {existingDepartments.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setEditCustomDeptMode(false)}
                    className="shrink-0 rounded-xl border border-slate-300 dark:border-white/15 px-2.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10"
                  >
                    List
                  </button>
                )}
              </div>
            )}
          </div>
          <ProgressButton
            type="submit"
            loading={editSaving}
            className="w-full rounded-xl px-4 py-2 text-sm font-semibold bg-indigo-600 text-white"
          >
            Save Details
          </ProgressButton>
        </form>
      </GlassModal>
    </div>
  );
}
