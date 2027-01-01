import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PublicLayout } from '../components/PublicLayout';
import { ProgressButton } from '../components/motion/MotionPrimitives';
import { apiFetch, ApiError } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { CheckCircle2, Eye, EyeOff, UserPlus } from 'lucide-react';

export function RegisterPage() {
  const { pushToast } = useToast();
  const reduced = useReducedMotion();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
        description: 'An Admin must approve your account before login.',
        variant: 'success',
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to submit registration.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout hideFooter>
      <div className="relative min-h-[calc(100dvh-5rem)] flex items-center justify-center px-4 py-6 pb-24 overflow-hidden">
        <div className="relative w-full max-w-md mx-auto">
          {/* Soft ambient animated glow matching LoginPage */}
          {!reduced && (
            <motion.div
              aria-hidden="true"
              animate={{
                scale: [1, 1.08, 1],
                opacity: [0.45, 0.7, 0.45],
              }}
              transition={{ repeat: Infinity, duration: 7, ease: 'easeInOut' }}
              className="pointer-events-none absolute -inset-6 -z-10 rounded-full bg-[radial-gradient(circle_at_65%_30%,rgba(42,168,140,0.20),transparent_55%),radial-gradient(circle_at_30%_70%,rgba(79,70,229,0.18),transparent_55%)] blur-2xl will-change-transform"
            />
          )}

        <motion.div
          initial={reduced ? { opacity: 1 } : { opacity: 0, x: 26, scale: 0.97 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, x: -26, scale: 0.97 }}
          transition={
            reduced
              ? { duration: 0.08 }
              : { duration: 0.42, ease: [0.16, 1, 0.3, 1] }
          }
          className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-slate-900/85 backdrop-blur-2xl p-5 sm:p-8 shadow-xl space-y-5 will-change-transform"
        >
          <AnimatePresence mode="wait" initial={false}>
            {created ? (
              <motion.div
                key="register-success"
                initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -6 }}
                transition={{ duration: reduced ? 0.1 : 0.38, ease: [0.16, 1, 0.3, 1] }}
                className="text-center py-4 space-y-3"
              >
                <motion.div
                  initial={reduced ? false : { scale: 0.5, rotate: -15 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                >
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                </motion.div>
                <h1 className="text-xl font-bold text-slate-950 dark:text-white">
                  Request Pending Approval
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Your Employee account request has been created. Once an Admin approves it, you can sign in.
                </p>
                <Link
                  to="/login"
                  className="inline-block rounded-xl px-4 py-2 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
                >
                  Back to Login
                </Link>
              </motion.div>
            ) : (
              <motion.div
                key="register-form"
                initial={false}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="space-y-5"
              >
                <motion.div
                  initial={reduced ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: reduced ? 0 : 0.06, ease: [0.16, 1, 0.3, 1] }}
                  className="text-center space-y-1"
                >
                  <motion.div
                    initial={reduced ? false : { scale: 0.7, rotate: 10, opacity: 0 }}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    transition={
                      reduced
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 320, damping: 20, delay: 0.1 }
                    }
                    className="w-11 h-11 rounded-2xl bg-indigo-500/10 dark:bg-sky-400/15 text-indigo-600 dark:text-sky-400 flex items-center justify-center mx-auto mb-3"
                  >
                    <UserPlus className="w-5 h-5" />
                  </motion.div>
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-950 dark:text-white">
                    Create Employee Account
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Public sign-ups create Employee accounts and require Admin approval.
                  </p>
                </motion.div>

                <AnimatePresence initial={false}>
                  {error && (
                    <motion.div
                      key={`reg-err-${error}`}
                      role="alert"
                      initial={reduced ? { opacity: 0 } : { opacity: 0, x: -6 }}
                      animate={reduced ? { opacity: 1 } : { opacity: 1, x: [0, -4, 4, -2, 2, 0] }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: reduced ? 0.1 : 0.35 }}
                      className="rounded-xl border border-rose-300 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2 text-xs text-rose-700 dark:text-rose-300"
                    >
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                <form onSubmit={handleSubmit} className="space-y-3.5">
                  <motion.div
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.38, delay: reduced ? 0 : 0.12, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm transition-shadow focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </motion.div>
                  <motion.div
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.38, delay: reduced ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm transition-shadow focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </motion.div>
                  <motion.div
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.38, delay: reduced ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Password (min 8 chars)
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 pl-3.5 pr-10 py-2 text-sm transition-shadow focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {password.length > 0 && (() => {
                      let score = 0;
                      if (password.length >= 8) score++;
                      if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
                      if (/\d/.test(password)) score++;
                      if (/[^A-Za-z0-9]/.test(password)) score++;
                      const label =
                        score <= 1 ? 'Weak' : score === 2 ? 'Fair' : score === 3 ? 'Good' : 'Strong';
                      const color =
                        score <= 1
                          ? 'bg-rose-500'
                          : score === 2
                            ? 'bg-amber-500'
                            : score === 3
                              ? 'bg-sky-500'
                              : 'bg-emerald-500';
                      return (
                        <div className="mt-2 space-y-1">
                          <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${color}`}
                              style={{ width: `${Math.max(25, score * 25)}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                            <span>Strength: <strong className="font-semibold text-slate-700 dark:text-slate-200">{label}</strong></span>
                            <span>{password.length >= 8 ? '8+ chars ✓' : `${8 - password.length} more chars`}</span>
                          </div>
                        </div>
                      );
                    })()}
                  </motion.div>
                  <motion.div
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.38, delay: reduced ? 0 : 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                  >
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Job Title
                      </label>
                      <input
                        type="text"
                        value={jobTitle}
                        onChange={(e) => setJobTitle(e.target.value)}
                        placeholder="Optional"
                        className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm transition-shadow focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                        className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm transition-shadow focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </motion.div>
                  <motion.div
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.38, delay: reduced ? 0 : 0.28, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <ProgressButton
                      type="submit"
                      loading={submitting}
                      loadingText="Submitting..."
                      className="w-full rounded-xl px-4 py-2.5 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white"
                    >
                      Request Employee Account
                    </ProgressButton>
                  </motion.div>
                </form>

                <motion.p
                  initial={reduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.35, delay: reduced ? 0 : 0.32 }}
                  className="text-center text-xs text-slate-500 dark:text-slate-400"
                >
                  Already have an account?{' '}
                  <Link
                    to="/login"
                    className="font-semibold text-indigo-600 dark:text-sky-400 hover:underline transition-colors"
                  >
                    Sign in
                  </Link>
                </motion.p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
        </div>
      </div>
    </PublicLayout>
  );
}

