import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  ApiError,
  apiFetch,
  loginOnce,
  setUnauthorizedHandler,
  startBackgroundHealthPing,
  waitForBackendReady,
  type ServerStatus,
} from '../lib/api';
import type { AuthResponse, Role, User } from '../types';

export interface LoginOptions {
  onWaitingForServer?: (attempt: number, nextDelayMs: number) => void;
  onStatusChange?: (status: ServerStatus) => void;
  signal?: AbortSignal;
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  serverStatus: ServerStatus;
  healthAttempt: number;
  retryServerCheck: () => void;
  login: (email: string, password: string, options?: LoginOptions) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  dashboardPath: (role?: Role) => string;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function dashboardPathForRole(role?: Role): string {
  if (role === 'ADMIN') return '/admin';
  if (role === 'MANAGER') return '/manager';
  return '/employee';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('rnc_token'));
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem('rnc_user');
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [serverStatus, setServerStatus] = useState<ServerStatus>('checking');
  const [healthAttempt, setHealthAttempt] = useState<number>(0);
  const [healthCheckId, setHealthCheckId] = useState<number>(0);
  const serverStatusRef = useRef<ServerStatus>('checking');

  useEffect(() => {
    serverStatusRef.current = serverStatus;
  }, [serverStatus]);

  const logout = useCallback(() => {
    localStorage.removeItem('rnc_token');
    localStorage.removeItem('rnc_user');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  useEffect(() => {
    setHealthAttempt(0);
    return startBackgroundHealthPing(
      (status) => {
        serverStatusRef.current = status;
        setServerStatus(status);
      },
      (attempt) => {
        setHealthAttempt(attempt);
      }
    );
  }, [healthCheckId]);

  const retryServerCheck = useCallback(() => {
    setHealthCheckId((id) => id + 1);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const me = await apiFetch<User>('/api/auth/me', { token });
      setUser(me);
      localStorage.setItem('rnc_user', JSON.stringify(me));
    } catch {
      // Handled by apiFetch 401 handler if unauthorized
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token && !user) {
      void refreshUser();
    }
  }, [token, user, refreshUser]);

  const login = useCallback(
    async (email: string, password: string, options?: LoginOptions): Promise<User> => {
      // Ensure backend is ready via GET /api/health before sending credentials once.
      if (serverStatusRef.current !== 'ready') {
        const ready = await waitForBackendReady({
          onStatus: (status) => {
            serverStatusRef.current = status;
            setServerStatus(status);
            options?.onStatusChange?.(status);
          },
          onAttempt: (attempt, nextDelayMs) => {
            setHealthAttempt(attempt);
            options?.onWaitingForServer?.(attempt, nextDelayMs);
          },
          signal: options?.signal,
        });

        if (!ready) {
          throw new ApiError(
            'Backend server is currently unavailable. Please wait a moment and try again.',
            0,
            { isNetworkError: true, isTimeout: true }
          );
        }
      }

      let res: AuthResponse;
      try {
        // Submit credentials strictly once — never re-POST during cold starts.
        res = await loginOnce<AuthResponse>(email, password, options?.signal);
      } catch (err) {
        if (err instanceof ApiError && err.isNetworkError) {
          serverStatusRef.current = 'waking';
          setServerStatus('waking');
          setHealthCheckId((id) => id + 1);
        }
        throw err;
      }

      localStorage.setItem('rnc_token', res.token);
      localStorage.setItem('rnc_user', JSON.stringify(res.user));
      setToken(res.token);
      setUser(res.user);
      return res.user;
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        serverStatus,
        healthAttempt,
        retryServerCheck,
        login,
        logout,
        refreshUser,
        dashboardPath: (r) => dashboardPathForRole(r ?? user?.role),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

