const RAW_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) || '';
export const API_BASE = RAW_BASE.replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

let unauthorizedHandler: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null) {
  unauthorizedHandler = fn;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string | null; skipAuthHandler?: boolean } = {}
): Promise<T> {
  const { token, skipAuthHandler, headers, ...rest } = options;
  const mergedHeaders = new Headers(headers);
  if (!mergedHeaders.has('Content-Type') && rest.body) {
    mergedHeaders.set('Content-Type', 'application/json');
  }
  if (token) {
    mergedHeaders.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: mergedHeaders,
  });

  if (res.status === 401 && !skipAuthHandler && unauthorizedHandler) {
    unauthorizedHandler();
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!res.ok) {
    const msg =
      typeof data === 'object' && data !== null && 'message' in data
        ? String((data as { message: unknown }).message)
        : `Request failed (${res.status})`;
    throw new ApiError(msg, res.status);
  }

  return data as T;
}

export async function loginWithRetry<T>(
  email: string,
  password: string,
  onRetryStatus?: (attempt: number) => void
): Promise<T> {
  const maxAttempts = 5;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await apiFetch<T>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
        skipAuthHandler: true,
      });
    } catch (err) {
      const isRetryable =
        !(err instanceof ApiError) || err.status === 502 || err.status === 503;
      if (!isRetryable || attempt === maxAttempts) {
        throw err;
      }
      onRetryStatus?.(attempt);
      await new Promise((r) => setTimeout(r, Math.min(4000, attempt * 1000)));
    }
  }
  throw new Error('Login failed');
}

export type ServerStatus = 'checking' | 'ready' | 'waking' | 'unreachable';

export function startBackgroundHealthPing(
  onStatus: (status: ServerStatus) => void
): () => void {
  let cancelled = false;
  const startedAt = Date.now();
  const maxDurationMs = 4 * 60 * 1000; // 4 minutes

  const ping = async () => {
    while (!cancelled) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6000);
        const res = await fetch(`${API_BASE}/api/health`, { signal: controller.signal });
        clearTimeout(timer);
        if (res.ok) {
          if (!cancelled) onStatus('ready');
          return;
        }
      } catch {
        // Ignore network errors while server wakes
      }

      if (cancelled) return;
      if (Date.now() - startedAt >= maxDurationMs) {
        onStatus('unreachable');
        return;
      }
      onStatus('waking');
      await new Promise((r) => setTimeout(r, 5000));
    }
  };

  onStatus('checking');
  void ping();

  return () => {
    cancelled = true;
  };
}

