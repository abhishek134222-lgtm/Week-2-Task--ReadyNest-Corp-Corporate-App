import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Globe, LogOut, Moon, Sun, User as UserIcon } from 'lucide-react';
import { Logo } from './Logo';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { apiFetch, ApiError } from '../lib/api';
import type { ProfileChangeRequest, ProfileRequestType } from '../types';
import { CopyButton, ProgressButton, RubberDrawer } from './motion/MotionPrimitives';

export interface DashboardTab {
  id: string;
  label: string;
}

export function DashboardLayout({
  title,
  tabs,
  activeTab,
  onTabChange,
  children,
}: {
  title: string;
  tabs: DashboardTab[];
  activeTab: string;
  onTabChange: (id: string) => void;
  children: ReactNode;
}) {
  const { user, token, logout, refreshUser } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const isAdmin = user?.role === 'ADMIN';

  const [profileOpen, setProfileOpen] = useState(false);
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [jobTitle, setJobTitle] = useState(user?.jobTitle ?? '');
  const [department, setDepartment] = useState(user?.department ?? '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPw, setChangingPw] = useState(false);

  const [reqType, setReqType] = useState<ProfileRequestType>('DETAILS_UPDATE');
  const [reqName, setReqName] = useState('');
  const [reqTitle, setReqTitle] = useState('');
  const [reqDept, setReqDept] = useState('');
  const [reqReason, setReqReason] = useState('');
  const [reqBusy, setReqBusy] = useState(false);
  const [myRequests, setMyRequests] = useState<ProfileChangeRequest[]>([]);

  const loadMyRequests = useCallback(async () => {
    if (!token || isAdmin) return;
    try {
      const data = await apiFetch<ProfileChangeRequest[]>('/api/profile-requests/me', { token });
      setMyRequests(data);
    } catch {
      // ignore
    }
  }, [token, isAdmin]);

  useEffect(() => {
    if (profileOpen && !isAdmin) {
      void loadMyRequests();
    }
  }, [profileOpen, isAdmin, loadMyRequests]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSavingProfile(true);
    try {
      await apiFetch('/api/auth/me', {
        method: 'PUT',
        token,
        body: JSON.stringify({ fullName, jobTitle, department }),
      });
      await refreshUser();
      pushToast({ title: 'Profile updated', variant: 'success' });
    } catch (err) {
      pushToast({
        title: 'Update failed',
        description: err instanceof ApiError ? err.message : 'Error updating profile',
        variant: 'error',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSubmitRequest = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setReqBusy(true);
    try {
      await apiFetch('/api/profile-requests', {
        method: 'POST',
        token,
        body: JSON.stringify({
          requestType: reqType,
          requestedFullName: reqType === 'DETAILS_UPDATE' ? reqName || undefined : undefined,
          requestedJobTitle: reqType === 'DETAILS_UPDATE' ? reqTitle || undefined : undefined,
          requestedDepartment: reqType === 'DETAILS_UPDATE' ? reqDept || undefined : undefined,
          reason: reqReason,
        }),
      });
      setReqName('');
      setReqTitle('');
      setReqDept('');
      setReqReason('');
      pushToast({
        title: 'Request submitted to Admin',
        description: 'An administrator will review your request.',
        variant: 'success',
      });
      await loadMyRequests();
    } catch (err) {
      pushToast({
        title: 'Request failed',
        description: err instanceof ApiError ? err.message : 'Could not submit request',
        variant: 'error',
      });
    } finally {
      setReqBusy(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setChangingPw(true);
    try {
      await apiFetch('/api/auth/change-password', {
        method: 'POST',
        token,
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      pushToast({
        title: 'Password changed',
        description: 'All sessions signed out. Please sign in with your new password.',
        variant: 'success',
      });
      logout();
      navigate('/login');
    } catch (err) {
      pushToast({
        title: 'Password change failed',
        description: err instanceof ApiError ? err.message : 'Could not change password',
        variant: 'error',
      });
    } finally {
      setChangingPw(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-slate-950/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/" className="shrink-0">
              <Logo />
            </Link>
            <span className="hidden sm:inline-block text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-sky-950/60 text-indigo-700 dark:text-sky-300 border border-indigo-200/80 dark:border-sky-400/20">
              {title}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Public Site</span>
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-xl border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/10"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setFullName(user?.fullName ?? '');
                setJobTitle(user?.jobTitle ?? '');
                setDepartment(user?.department ?? '');
                setProfileOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span className="max-w-[110px] truncate">{user?.fullName}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-950"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Directional Tab Bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto pb-2">
          {tabs.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`relative px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'text-indigo-700 dark:text-sky-300'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="dashboard-tab-pill"
                    transition={
                      reduced ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 32 }
                    }
                    className="absolute inset-0 rounded-xl bg-indigo-500/12 dark:bg-sky-400/15 border border-indigo-500/20 dark:border-sky-400/25"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={reduced ? { opacity: 0 } : { opacity: 0, x: 10 }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, x: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, x: -10 }}
            transition={{ duration: reduced ? 0.08 : 0.18 }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      <RubberDrawer
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        title="Profile & Security"
      >
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">Name</span>
              <span className="font-semibold">{user?.fullName}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">Email</span>
              <div className="flex items-center gap-2">
                <span className="font-semibold">{user?.email}</span>
                {user?.email && <CopyButton text={user.email} />}
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Role</span>
              <span className="font-semibold">{user?.role}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Job Title</span>
              <span className="font-semibold">{user?.jobTitle || '—'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Department</span>
              <span className="font-semibold">{user?.department || '—'}</span>
            </div>
          </div>

          {isAdmin ? (
            <form onSubmit={handleSaveProfile} className="space-y-3">
              <h3 className="text-sm font-bold">Update Admin Profile</h3>
              <input
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="Job Title"
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Department"
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
              <ProgressButton
                type="submit"
                loading={savingProfile}
                loadingText="Saving..."
                className="w-full rounded-xl px-4 py-2 text-sm font-semibold bg-indigo-600 text-white"
              >
                Save Profile
              </ProgressButton>
            </form>
          ) : (
            <div className="space-y-4">
              <form onSubmit={handleSubmitRequest} className="space-y-3">
                <h3 className="text-sm font-bold">Request Change from Admin</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Account details can only be edited by an Admin. Submit a request below.
                </p>
                <select
                  value={reqType}
                  onChange={(e) => setReqType(e.target.value as ProfileRequestType)}
                  className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                >
                  <option value="DETAILS_UPDATE">Update Profile Details</option>
                  <option value="PASSWORD_RESET">Request Password Reset</option>
                </select>
                {reqType === 'DETAILS_UPDATE' && (
                  <>
                    <input
                      type="text"
                      value={reqName}
                      onChange={(e) => setReqName(e.target.value)}
                      placeholder="New Full Name (optional)"
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={reqTitle}
                      onChange={(e) => setReqTitle(e.target.value)}
                      placeholder="New Job Title (optional)"
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={reqDept}
                      onChange={(e) => setReqDept(e.target.value)}
                      placeholder="New Department (optional)"
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                  </>
                )}
                <textarea
                  required
                  minLength={5}
                  rows={2}
                  value={reqReason}
                  onChange={(e) => setReqReason(e.target.value)}
                  placeholder="Reason for request..."
                  className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
                <ProgressButton
                  type="submit"
                  loading={reqBusy}
                  loadingText="Submitting..."
                  className="w-full rounded-xl px-4 py-2 text-sm font-semibold bg-indigo-600 text-white"
                >
                  Submit Request
                </ProgressButton>
              </form>

              {myRequests.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-white/10">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    My Requests
                  </h4>
                  {myRequests.slice(0, 5).map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl border border-slate-200 dark:border-white/10 p-2.5 text-xs space-y-0.5"
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span>{r.requestType.replace('_', ' ')}</span>
                        <span>{r.status}</span>
                      </div>
                      <p className="text-slate-500">{r.reason}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-3 pt-4 border-t border-slate-200 dark:border-white/10">
            <h3 className="text-sm font-bold">Change Password</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Changing your password immediately invalidates all active sessions.
            </p>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 8 chars)"
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <ProgressButton
              type="submit"
              loading={changingPw}
              loadingText="Updating..."
              className="w-full rounded-xl px-4 py-2 text-sm font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-950"
            >
              Update Password
            </ProgressButton>
          </form>
        </div>
      </RubberDrawer>
    </div>
  );
}
