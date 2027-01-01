import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PublicLayout } from '../components/PublicLayout';
import { useAuth, dashboardPathForRole } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError, type ServerStatus } from '../lib/api';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, RefreshCw } from 'lucide-react';

export function LoginPage() {
  const { login, serverStatus, healthAttempt, retryServerCheck } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);
  const [waitingNote, setWaitingNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const navTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevServerStatusRef = useRef<ServerStatus>(serverStatus);

  useEffect(() => {
    const prev = prevServerStatusRef.current;
    prevServerStatusRef.current = serverStatus;
    if (prev === 'waking' && serverStatus === 'ready') {
      pushToast({
        title: 'Server is ready',
        description: 'You can sign in now.',
        variant: 'success',
        durationMs: 3800,
      });
    }
  }, [serverStatus, pushToast]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (navTimerRef.current) clearTimeout(navTimerRef.current);
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || loginSuccess) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);
    setWaitingNote(null);
    setSubmitting(true);
    try {
      const user = await login(email, password, {
        signal: controller.signal,
        onStatusChange: (status) => {
          if (status === 'ready') {
            setWaitingNote('Server is ready. Signing you in...');
          }
        },
        onWaitingForServer: (attempt, nextDelayMs) => {
          const secs = Math.max(1, Math.round(nextDelayMs / 1000));
          setWaitingNote(
            `Backend server is waking up (check #${attempt}). Checking again in ${secs}s — your credentials will be sent once it is ready.`
          );
        },
      });
      setWaitingNote(null);
      setSubmitting(false);
      setLoginSuccess(true);
      pushToast({ title: `Welcome back, ${user.fullName}`, variant: 'success' });
      const target = dashboardPathForRole(user.role);
      navTimerRef.current = setTimeout(() => {
        navigate(target, { replace: true });
      }, reduced ? 120 : 650);
    } catch (err) {
      if (err instanceof ApiError && err.message === 'Request cancelled.') {
        return;
      }
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Unable to reach server. Please check your connection and try again.';
      setError(msg);
      setSubmitting(false);
      setWaitingNote(null);
    }
  };

  const buttonLoadingText = waitingNote
    ? 'Waiting for server...'
    : 'Signing in...';

  return (
    <PublicLayout hideFooter>
      <div className="relative min-h-[calc(100dvh-5rem)] flex items-center justify-center px-4 py-6 pb-24 sm:pb-24 overflow-hidden">
        <div className="relative w-full max-w-md mx-auto">
          {/* Soft ambient animated glow behind the login card */}
          {!reduced && (
            <motion.div
              aria-hidden="true"
              animate={{
                scale: [1, 1.08, 1],
                opacity: [0.45, 0.7, 0.45],
              }}
              transition={{ repeat: Infinity, duration: 7, ease: 'easeInOut' }}
              className="pointer-events-none absolute -inset-6 -z-10 rounded-full bg-[radial-gradient(circle_at_35%_30%,rgba(79,70,229,0.20),transparent_55%),radial-gradient(circle_at_70%_70%,rgba(42,168,140,0.18),transparent_55%)] blur-2xl will-change-transform"
            />
          )}

        <motion.div
          initial={reduced ? { opacity: 1 } : { opacity: 0, x: -26, scale: 0.97 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, x: 26, scale: 0.97 }}
          transition={
            reduced
              ? { duration: 0.08 }
              : { duration: 0.42, ease: [0.16, 1, 0.3, 1] }
          }
          className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-slate-900/85 backdrop-blur-2xl p-5 sm:p-8 shadow-xl space-y-5 will-change-transform"
        >
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: reduced ? 0 : 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="text-center space-y-1"
          >
            <motion.div
              initial={reduced ? false : { scale: 0.7, rotate: -10, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 320, damping: 20, delay: 0.12 }
              }
              className="w-11 h-11 rounded-2xl bg-indigo-500/10 dark:bg-sky-400/15 text-indigo-600 dark:text-sky-400 flex items-center justify-center mx-auto mb-3"
            >
              <Lock className="w-5 h-5" />
            </motion.div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-950 dark:text-white">
              Sign in to ReadyNestCorp
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Access your Admin, Manager, or Employee workspace
            </p>
          </motion.div>

          <AnimatePresence mode="popLayout" initial={false}>
            {serverStatus === 'checking' && !submitting && (
              <motion.div
                key="status-checking"
                role="status"
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-center gap-2 rounded-xl border border-sky-300/70 dark:border-sky-500/30 bg-sky-50 dark:bg-sky-950/40 px-3.5 py-2 text-xs text-sky-800 dark:text-sky-200"
              >
                <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" />
                <span>Checking backend server status...</span>
              </motion.div>
            )}

            {serverStatus === 'waking' && !waitingNote && (
              <motion.div
                key="status-waking"
                role="status"
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-start gap-2 rounded-xl border border-amber-300/70 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-200"
              >
                <Loader2 className="w-3.5 h-3.5 mt-0.5 shrink-0 animate-spin" />
                <span>
                  Backend server is waking up{healthAttempt > 0 ? ` (attempt ${healthAttempt})` : ''}.
                  Submitting now will wait until it is ready before sending your login.
                </span>
              </motion.div>
            )}

            {serverStatus === 'unreachable' && !submitting && (
              <motion.div
                key="status-unreachable"
                role="alert"
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-300 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300"
              >
                <span className="inline-flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  Backend server did not respond in time.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    retryServerCheck();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-300/80 dark:border-rose-500/40 bg-white/80 dark:bg-slate-900/60 px-2.5 py-1 font-semibold hover:bg-white dark:hover:bg-slate-900 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  Retry Connection
                </button>
              </motion.div>
            )}

            {waitingNote && (
              <motion.div
                key="status-waiting-note"
                role="status"
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-start gap-2 rounded-xl border border-sky-300/70 dark:border-sky-500/30 bg-sky-50 dark:bg-sky-950/40 px-3.5 py-2 text-xs text-sky-800 dark:text-sky-200"
              >
                <Loader2 className="w-3.5 h-3.5 mt-0.5 shrink-0 animate-spin" />
                <span>{waitingNote}</span>
              </motion.div>
            )}

            {error && (
              <motion.div
                key={`error-${error}`}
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

          <form onSubmit={handleSubmit} className="space-y-4">
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: reduced ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Work Email
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@readynestcorp.com"
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm transition-shadow focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </motion.div>

            <motion.div
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: reduced ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 pl-3.5 pr-10 py-2.5 text-sm transition-shadow focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
            </motion.div>

            <motion.div
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: reduced ? 0 : 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="flex justify-center pt-1"
            >
              <motion.button
                type="submit"
                disabled={submitting || loginSuccess}
                aria-busy={submitting}
                aria-label={
                  loginSuccess
                    ? 'Signed in successfully'
                    : submitting
                      ? buttonLoadingText
                      : 'Sign In'
                }
                initial={false}
                animate={
                  loginSuccess
                    ? {
                        maxWidth: 48,
                        borderRadius: 9999,
                        scale: reduced ? 1 : [1, 1.07, 1],
                        backgroundColor: '#10b981',
                      }
                    : submitting
                      ? {
                          maxWidth: 48,
                          borderRadius: 9999,
                          scale: 1,
                          backgroundColor: '#4f46e5',
                        }
                      : {
                          maxWidth: 380,
                          borderRadius: 12,
                          scale: 1,
                          backgroundColor: '#4f46e5',
                        }
                }
                whileTap={
                  submitting || loginSuccess || reduced ? undefined : { scale: 0.97 }
                }
                transition={
                  reduced
                    ? { duration: 0.1 }
                    : {
                        maxWidth: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
                        borderRadius: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
                        scale: { duration: 0.38, ease: [0.22, 1, 0.36, 1] },
                        backgroundColor: { duration: 0.35, ease: 'easeOut' },
                      }
                }
                className="relative w-full h-12 inline-flex items-center justify-center overflow-hidden text-sm font-semibold text-white shadow-md hover:brightness-110 disabled:cursor-default cursor-pointer will-change-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
              >
                <AnimatePresence mode="wait" initial={false}>
                  {loginSuccess ? (
                    <motion.span
                      key="btn-success"
                      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="inline-flex items-center justify-center"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2.75}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <motion.path
                          d="M5 13l4 4L19 7"
                          initial={reduced ? { pathLength: 1 } : { pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ duration: 0.35, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                        />
                      </svg>
                    </motion.span>
                  ) : submitting ? (
                    <motion.span
                      key="btn-loading"
                      initial={{ opacity: 0, scale: 0.7 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.7 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="inline-flex items-center justify-center"
                    >
                      <Loader2 className="w-5 h-5 animate-spin" />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="btn-idle"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                      className="whitespace-nowrap px-4"
                    >
                      Sign In
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            </motion.div>
          </form>

          <motion.p
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: reduced ? 0 : 0.34 }}
            className="text-center text-xs text-slate-500 dark:text-slate-400"
          >
            New employee?{' '}
            <Link to="/register" className="font-semibold text-indigo-600 dark:text-sky-400 hover:underline">
              Create account
            </Link>
          </motion.p>
        </motion.div>
        </div>
      </div>
    </PublicLayout>
  );
}

