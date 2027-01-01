import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../components/PublicLayout';
import { ProgressButton } from '../components/motion/MotionPrimitives';
import { apiFetch, ApiError } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { CheckCircle2, UserPlus } from 'lucide-react';

export function RegisterPage() {
  const { pushToast } = useToast();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [department, setDepartment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          email,
          password,
          jobTitle: jobTitle || undefined,
          department: department || undefined,
        }),
        skipAuthHandler: true,
      });
      setCreated(true);
      pushToast({
        title: 'Account request submitted',
        description: 'An Admin or Manager must approve your account before login.',
        variant: 'success',
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to submit registration.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-slate-900/85 backdrop-blur-2xl p-6 sm:p-8 shadow-xl space-y-5">
          {created ? (
            <div className="text-center py-4 space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <h1 className="text-xl font-bold text-slate-950 dark:text-white">
                Request Pending Approval
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Your Employee account request has been created. Once an Admin or Manager approves it, you can sign in.
              </p>
              <Link
                to="/login"
                className="inline-block rounded-xl px-4 py-2 text-sm font-semibold bg-indigo-600 text-white"
              >
                Back to Login
              </Link>
            </div>
          ) : (
            <>
              <div className="text-center space-y-1">
                <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 dark:bg-sky-400/15 text-indigo-600 dark:text-sky-400 flex items-center justify-center mx-auto mb-3">
                  <UserPlus className="w-5 h-5" />
                </div>
                <h1 className="text-2xl font-bold text-slate-950 dark:text-white">
                  Create Employee Account
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Public sign-ups create Employee accounts and require Admin or Manager approval.
                </p>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-300 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2 text-xs text-rose-700 dark:text-rose-300">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Password (min 8 chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Job Title
                    </label>
                    <input
                      type="text"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      placeholder="Optional"
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Department
                    </label>
                    <input
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="Optional"
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
                <ProgressButton
                  type="submit"
                  loading={submitting}
                  loadingText="Submitting..."
                  className="w-full rounded-xl px-4 py-2.5 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  Request Employee Account
                </ProgressButton>
              </form>

              <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                Already have an account?{' '}
                <Link to="/login" className="font-semibold text-indigo-600 dark:text-sky-400 hover:underline">
                  Sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}

