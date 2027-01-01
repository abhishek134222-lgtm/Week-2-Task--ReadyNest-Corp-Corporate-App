const RAW_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) || '';
export const API_BASE = RAW_BASE.replace(/\/+$/, '');

const DEFAULT_REQUEST_TIMEOUT_MS = 15_000;
const HEALTH_PING_TIMEOUT_MS = 6_000;
const HEALTH_INITIAL_DELAY_MS = 1_000;
const HEALTH_MAX_DELAY_MS = 12_000;
const HEALTH_BACKOFF_FACTOR = 2;
const HEALTH_OVERALL_TIMEOUT_MS = 120_000; // 2 minutes total

export class ApiError extends Error {
  status: number;
  isTimeout: boolean;
  isNetworkError: boolean;
  constructor(
    message: string,
    status: number,
    options?: { isTimeout?: boolean; isNetworkError?: boolean }
  ) {
    super(message);
    this.status = status;
    this.isTimeout = options?.isTimeout ?? false;
    this.isNetworkError = options?.isNetworkError ?? false;
  }
}

let unauthorizedHandler: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null) {
  unauthorizedHandler = fn;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & {
    token?: string | null;
    skipAuthHandler?: boolean;
    timeoutMs?: number;
  } = {}
): Promise<T> {
  const {
    token,
    skipAuthHandler,
    timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
    headers,
    signal: externalSignal,
    ...rest
  } = options;
  const mergedHeaders = new Headers(headers);
  if (!mergedHeaders.has('Content-Type') && rest.body) {
    mergedHeaders.set('Content-Type', 'application/json');
  }
  if (token) {
    mergedHeaders.set('Authorization', `Bearer ${token}`);
  }

  const controller = new AbortController();
  let timedOut = false;
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...rest,
      headers: mergedHeaders,
      signal: controller.signal,
    });
  } catch (err) {
    if (timedOut) {
      throw new ApiError('Request timed out. Please try again.', 0, {
        isTimeout: true,
        isNetworkError: true,
      });
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Request cancelled.', 0, { isNetworkError: true });
    }
    throw new ApiError(
      'Unable to reach server. Please check your connection and try again.',
      0,
      { isNetworkError: true }
    );
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }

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

export type ServerStatus = 'checking' | 'ready' | 'waking' | 'unreachable';

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<boolean> {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve(false);
      return;
    }
    const timer = setTimeout(() => {
      cleanup();
      resolve(true);
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      cleanup();
      resolve(false);
    };
    const cleanup = () => {
      signal?.removeEventListener('abort', onAbort);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function pingHealthOnce(signal?: AbortSignal): Promise<boolean> {
  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) return false;
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }
  const timer = setTimeout(() => controller.abort(), HEALTH_PING_TIMEOUT_MS);

  try {
    const res = await fetch(`${API_BASE}/api/health`, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return false;
    const data = (await res.json().catch(() => null)) as { status?: string } | null;
    return data?.status === 'UP';
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export interface ReadinessCallbacks {
  onStatus?: (status: ServerStatus) => void;
  onAttempt?: (attempt: number, nextDelayMs: number) => void;
  timeoutMs?: number;
  signal?: AbortSignal;
}

/**
 * Waits for GET /api/health to report HTTP 200 with { status: "UP" } using
 * exponential backoff and a bounded overall timeout.
 */
export async function waitForBackendReady({
  onStatus,
  onAttempt,
  timeoutMs = HEALTH_OVERALL_TIMEOUT_MS,
  signal,
}: ReadinessCallbacks = {}): Promise<boolean> {
  const startedAt = Date.now();
  let delayMs = HEALTH_INITIAL_DELAY_MS;
  let attempt = 1;

  onStatus?.('checking');

  while (!signal?.aborted) {
    const ready = await pingHealthOnce(signal);
    if (signal?.aborted) return false;
    if (ready) {
      onStatus?.('ready');
      return true;
    }

    const elapsed = Date.now() - startedAt;
    const remaining = timeoutMs - elapsed;
    if (remaining <= 0) {
      onStatus?.('unreachable');
      return false;
    }

    const waitMs = Math.min(delayMs, remaining);
    onStatus?.('waking');
    onAttempt?.(attempt, waitMs);

    const completed = await sleepWithAbort(waitMs, signal);
    if (!completed) return false;

    delayMs = Math.min(HEALTH_MAX_DELAY_MS, delayMs * HEALTH_BACKOFF_FACTOR);
    attempt += 1;
  }

  return false;
}

/**
 * Submits credentials once (never retrying POST /api/auth/login during wake-up).
 * Readiness should be verified via waitForBackendReady() before calling this.
 */
export async function loginOnce<T>(
  email: string,
  password: string,
  signal?: AbortSignal
): Promise<T> {
  return apiFetch<T>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
    skipAuthHandler: true,
    timeoutMs: DEFAULT_REQUEST_TIMEOUT_MS,
    signal,
  });
}

export function startBackgroundHealthPing(
  onStatus: (status: ServerStatus) => void,
  onAttempt?: (attempt: number, nextDelayMs: number) => void
): () => void {
  const controller = new AbortController();
  void waitForBackendReady({
    onStatus,
    onAttempt,
    timeoutMs: HEALTH_OVERALL_TIMEOUT_MS,
    signal: controller.signal,
  });
  return () => {
    controller.abort();
  };
}

