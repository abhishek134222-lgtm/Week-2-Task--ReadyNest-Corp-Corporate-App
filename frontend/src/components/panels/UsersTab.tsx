import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Check, UserCheck, X as XIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiFetch, ApiError } from '../../lib/api';
import type { Role, User } from '../../types';
import {
  HoldToConfirmButton,
  ProgressButton,
  SkeletonBlock,
  SquashToggle,
} from '../motion/MotionPrimitives';

export function UsersTab() {
  const { user: currentUser, token } = useAuth();
  const { pushToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<User[]>([]);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('EMPLOYEE');
  const [department, setDepartment] = useState('');
  const [creating, setCreating] = useState(false);

  const isAdmin = currentUser?.role === 'ADMIN';

  const loadUsers = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await apiFetch<User[]>('/api/users', { token });
      setUsers(data);
    } catch (err) {
      pushToast({
        title: 'Failed to load users',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [token, pushToast]);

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
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="EMPLOYEE">Employee</option>
              <option value="MANAGER">Manager</option>
              <option value="ADMIN">Admin</option>
            </select>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="Department"
              className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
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
              return (
                <tr key={u.id}>
                  <td className="py-2.5 pr-4 font-semibold">{u.fullName}</td>
                  <td className="py-2.5 pr-4">{u.email}</td>
                  <td className="py-2.5 pr-4">{u.role}</td>
                  <td className="py-2.5 pr-4">{u.status}</td>
                  {isAdmin && (
                    <td className="py-2.5 pr-4">
                      {!isSelf ? (
                        <SquashToggle
                          checked={u.active}
                          label={`Toggle ${u.fullName} active`}
                          onChange={() => handleToggleActive(u)}
                        />
                      ) : (
                        <span className="text-xs text-slate-400">Self</span>
                      )}
                    </td>
                  )}
                  {isAdmin && (
                    <td className="py-2.5">
                      {!isSelf && (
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
    </div>
  );
}
