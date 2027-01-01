import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  apiFetch,
  loginWithRetry,
  setUnauthorizedHandler,
  startBackgroundHealthPing,
  type ServerStatus,
} from '../lib/api';
import type { AuthResponse, Role, User } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  serverStatus: ServerStatus;
  login: (email: string, password: string, onRetry?: (attempt: number) => void) => Promise<User>;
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
    return startBackgroundHealthPing(setServerStatus);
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
    async (email: string, password: string, onRetry?: (attempt: number) => void): Promise<User> => {
      const res = await loginWithRetry<AuthResponse>(email, password, onRetry);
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

