import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Calendar, Clock, Check, X as XIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiFetch, ApiError } from '../../lib/api';
import type { AttendanceRecord, LeaveRequest, LeaveType } from '../../types';
import {
  LiquidHeartButton,
  ProgressButton,
  SkeletonBlock,
} from '../motion/MotionPrimitives';

function todayIST(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function formatIST(iso?: string | null): string {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(iso));
}

export function AttendanceLeaveTab() {
  const { user, token } = useAuth();
  const { pushToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [myAttendance, setMyAttendance] = useState<AttendanceRecord[]>([]);
  const [teamAttendance, setTeamAttendance] = useState<AttendanceRecord[]>([]);
  const [myLeaves, setMyLeaves] = useState<LeaveRequest[]>([]);
  const [teamLeaves, setTeamLeaves] = useState<LeaveRequest[]>([]);

  const [notes, setNotes] = useState('');
  const [attBusy, setAttBusy] = useState(false);

  const [leaveType, setLeaveType] = useState<LeaveType>('ANNUAL');
  const [startDate, setStartDate] = useState(todayIST());
  const [endDate, setEndDate] = useState(todayIST());
  const [reason, setReason] = useState('');
  const [leaveBusy, setLeaveBusy] = useState(false);

  const [kudosLiked, setKudosLiked] = useState(false);
  const [kudosCount, setKudosCount] = useState(0);

  const isPrivileged = user?.role === 'ADMIN' || user?.role === 'MANAGER';

  const loadData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [attMe, lvMe] = await Promise.all([
        apiFetch<AttendanceRecord[]>('/api/attendance/me', { token }),
        apiFetch<LeaveRequest[]>('/api/leaves/me', { token }),
      ]);
      setMyAttendance(attMe);
      setMyLeaves(lvMe);

      if (isPrivileged) {
        const [attAll, lvAll] = await Promise.all([
          apiFetch<AttendanceRecord[]>('/api/attendance', { token }),
          apiFetch<LeaveRequest[]>('/api/leaves', { token }),
        ]);
        setTeamAttendance(attAll);
        setTeamLeaves(lvAll);
      }
    } catch (err) {
      pushToast({
        title: 'Failed to load attendance/leave',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [token, isPrivileged, pushToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const todayRecord = useMemo(() => {
    const today = todayIST();
    return myAttendance.find((r) => r.workDate === today) ?? null;
  }, [myAttendance]);

  const handleCheckIn = async () => {
    if (!token) return;
    setAttBusy(true);
    try {
      await apiFetch('/api/attendance/check-in', {
        method: 'POST',
        token,
        body: JSON.stringify({ notes }),
      });
      setNotes('');
      pushToast({ title: 'Checked in for today (IST)', variant: 'success' });
      await loadData();
    } catch (err) {
      pushToast({
        title: 'Check-in failed',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setAttBusy(false);
    }
  };

  const handleCheckOut = async () => {
    if (!token) return;
    setAttBusy(true);
    try {
      await apiFetch('/api/attendance/check-out', {
        method: 'POST',
        token,
        body: JSON.stringify({ notes }),
      });
      setNotes('');
      pushToast({ title: 'Checked out for today (IST)', variant: 'success' });
      await loadData();
    } catch (err) {
      pushToast({
        title: 'Check-out failed',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setAttBusy(false);
    }
  };

  const handleApplyLeave = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setLeaveBusy(true);
    try {
      await apiFetch('/api/leaves', {
        method: 'POST',
        token,
        body: JSON.stringify({ leaveType, startDate, endDate, reason }),
      });
      setReason('');
      pushToast({ title: 'Leave request submitted', variant: 'success' });
      await loadData();
    } catch (err) {
      pushToast({
        title: 'Leave request failed',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setLeaveBusy(false);
    }
  };

  const handleDecide = async (id: number, status: 'APPROVED' | 'REJECTED') => {
    if (!token) return;
    try {
      await apiFetch(`/api/leaves/${id}/decide`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status }),
      });
      pushToast({ title: `Leave ${status.toLowerCase()}`, variant: 'success' });
      await loadData();
    } catch (err) {
      pushToast({
        title: 'Decision failed',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleCancelLeave = async (leave: LeaveRequest) => {
    if (!token) return;
    try {
      await apiFetch(`/api/leaves/${leave.id}`, { method: 'DELETE', token });
      pushToast({
        title: 'Leave request withdrawn',
        variant: 'info',
        onUndo: async () => {
          await apiFetch('/api/leaves', {
            method: 'POST',
            token,
            body: JSON.stringify({
              leaveType: leave.leaveType,
              startDate: leave.startDate,
              endDate: leave.endDate,
              reason: leave.reason,
            }),
          });
          await loadData();
        },
      });
      await loadData();
    } catch (err) {
      pushToast({
        title: 'Could not withdraw leave',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <SkeletonBlock className="h-36 w-full" />
        <SkeletonBlock className="h-56 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Attendance Today */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-600 dark:text-sky-400" />
              <span>Daily Attendance (Asia/Kolkata)</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Server date: {todayIST()} &bull; One check-in and check-out per day
            </p>
          </div>
          <LiquidHeartButton
            liked={kudosLiked}
            count={kudosCount}
            onToggle={() => {
              setKudosLiked((l) => !l);
              setKudosCount((c) => (kudosLiked ? Math.max(0, c - 1) : c + 1));
            }}
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional shift note..."
            className="flex-1 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm"
          />
          {!todayRecord ? (
            <ProgressButton
              type="button"
              loading={attBusy}
              onClick={handleCheckIn}
              className="rounded-xl px-5 py-2 text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              Check In
            </ProgressButton>
          ) : !todayRecord.checkOutTime ? (
            <ProgressButton
              type="button"
              loading={attBusy}
              onClick={handleCheckOut}
              className="rounded-xl px-5 py-2 text-sm font-semibold bg-amber-600 hover:bg-amber-700 text-white"
            >
              Check Out (In at {formatIST(todayRecord.checkInTime)})
            </ProgressButton>
          ) : (
            <span className="rounded-xl px-4 py-2 text-xs font-semibold bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200">
              Completed: {formatIST(todayRecord.checkInTime)} &rarr; {formatIST(todayRecord.checkOutTime)}
            </span>
          )}
        </div>

        {myAttendance.length > 0 && (
          <div className="overflow-x-auto pt-2">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/10">
                <tr>
                  <th className="py-2 pr-4">Date (IST)</th>
                  <th className="py-2 pr-4">Check In</th>
                  <th className="py-2 pr-4">Check Out</th>
                  <th className="py-2">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {myAttendance.slice(0, 10).map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-4 font-medium">{r.workDate}</td>
                    <td className="py-2 pr-4">{formatIST(r.checkInTime)}</td>
                    <td className="py-2 pr-4">{formatIST(r.checkOutTime)}</td>
                    <td className="py-2 text-slate-500 dark:text-slate-400">{r.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Leave Request & My Leaves */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleApplyLeave}
          className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-6 space-y-4"
        >
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-600 dark:text-sky-400" />
            <span>Request Leave</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Type</label>
              <select
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value as LeaveType)}
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                <option value="ANNUAL">Annual</option>
                <option value="SICK">Sick</option>
                <option value="CASUAL">Casual</option>
                <option value="UNPAID">Unpaid</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Start Date</label>
              <input
                type="date"
                required
                min={todayIST()}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">End Date</label>
              <input
                type="date"
                required
                min={startDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Reason</label>
            <textarea
              required
              minLength={5}
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Briefly explain your leave request..."
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <ProgressButton
            type="submit"
            loading={leaveBusy}
            className="rounded-xl px-5 py-2 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            Submit Leave Request
          </ProgressButton>
        </form>

        <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-6 space-y-3">
          <h2 className="text-lg font-bold">My Leave Requests</h2>
          {myLeaves.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No leave requests yet.</p>
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {myLeaves.map((l) => (
                <div
                  key={l.id}
                  className="rounded-2xl border border-slate-200/80 dark:border-white/10 p-3.5 flex items-start justify-between gap-3"
                >
                  <div className="text-xs space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold">{l.leaveType}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold ${
                          l.status === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : l.status === 'REJECTED'
                              ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        }`}
                      >
                        {l.status}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">
                      {l.startDate} &rarr; {l.endDate}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">{l.reason}</p>
                  </div>
                  {l.status === 'PENDING' && (
                    <button
                      type="button"
                      onClick={() => handleCancelLeave(l)}
                      className="text-xs font-semibold text-rose-600 hover:underline shrink-0"
                    >
                      Withdraw
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Team / All Leave Approvals & Team Attendance for Admin & Manager */}
      {isPrivileged && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-6 space-y-3">
            <h2 className="text-lg font-bold">
              {user?.role === 'ADMIN' ? 'All Leave Requests' : 'Team Leave Requests'}
            </h2>
            {teamLeaves.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">No requests to review.</p>
            ) : (
              <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                {teamLeaves.map((l) => {
                  const isOwn = l.userId === user?.id;
                  return (
                    <div
                      key={l.id}
                      className="rounded-2xl border border-slate-200/80 dark:border-white/10 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="text-xs space-y-1">
                        <p className="font-bold">
                          {l.userName} ({l.leaveType})
                        </p>
                        <p className="text-slate-600 dark:text-slate-300">
                          {l.startDate} &rarr; {l.endDate} &bull; {l.status}
                        </p>
                        <p className="text-slate-500 dark:text-slate-400">{l.reason}</p>
                      </div>
                      {l.status === 'PENDING' && !isOwn && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleDecide(l.id, 'APPROVED')}
                            aria-label="Approve leave"
                            className="p-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDecide(l.id, 'REJECTED')}
                            aria-label="Reject leave"
                            className="p-2 rounded-xl bg-rose-600 text-white hover:bg-rose-700"
                          >
                            <XIcon className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-6 space-y-3">
            <h2 className="text-lg font-bold">
              {user?.role === 'ADMIN' ? 'Organization Attendance' : 'Team Attendance'}
            </h2>
            {teamAttendance.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">No attendance logs yet.</p>
            ) : (
              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-slate-500 border-b border-slate-200 dark:border-white/10">
                    <tr>
                      <th className="py-2 pr-3">Employee</th>
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 pr-3">In</th>
                      <th className="py-2">Out</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                    {teamAttendance.slice(0, 20).map((r) => (
                      <tr key={r.id}>
                        <td className="py-2 pr-3 font-medium">{r.userName}</td>
                        <td className="py-2 pr-3">{r.workDate}</td>
                        <td className="py-2 pr-3">{formatIST(r.checkInTime)}</td>
                        <td className="py-2">{formatIST(r.checkOutTime)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
