import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PublicLayout } from '../components/PublicLayout';
import { ProgressButton } from '../components/motion/MotionPrimitives';
import { useAuth, dashboardPathForRole } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/api';
import { Lock } from 'lucide-react';

export function LoginPage() {
  const { login, serverStatus } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [retryNote, setRetryNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setRetryNote(null);
    setSubmitting(true);
    try {
      const user = await login(email, password, (attempt) => {
        setRetryNote(`Server is waking up, retrying (${attempt}/4)...`);
      });
      pushToast({ title: `Welcome back, ${user.fullName}`, variant: 'success' });
      navigate(dashboardPathForRole(user.role), { replace: true });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to reach server.';
      setError(msg);
    } finally {
      setSubmitting(false);
      setRetryNote(null);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-slate-900/85 backdrop-blur-2xl p-6 sm:p-8 shadow-xl space-y-5">
          <div className="text-center space-y-1">
            <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 dark:bg-sky-400/15 text-indigo-600 dark:text-sky-400 flex items-center justify-center mx-auto mb-3">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-slate-950 dark:text-white">
              Sign in to ReadyNestCorp
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Access your Admin, Manager, or Employee workspace
            </p>
          </div>

          {serverStatus === 'waking' && (
            <div className="rounded-xl border border-amber-300/70 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-200">
              Backend server is waking up in the background. You can submit login anytime.
            </div>
          )}

          {retryNote && (
            <div className="rounded-xl border border-sky-300/70 dark:border-sky-500/30 bg-sky-50 dark:bg-sky-950/40 px-3.5 py-2 text-xs text-sky-800 dark:text-sky-200">
              {retryNote}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-300 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Work Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@readynestcorp.com"
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <ProgressButton
              type="submit"
              loading={submitting}
              loadingText="Signing in..."
              className="w-full rounded-xl px-4 py-2.5 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
            >
              Sign In
            </ProgressButton>
          </form>

          <p className="text-center text-xs text-slate-500 dark:text-slate-400">
            New employee?{' '}
            <Link to="/register" className="font-semibold text-indigo-600 dark:text-sky-400 hover:underline">
              Create account
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}

