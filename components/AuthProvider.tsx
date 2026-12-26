'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export interface AuthUser {
  id: string;
  email: string;
}

export type AuthResult = { ok: true } | { ok: false; error: string };

interface AuthContextValue {
  user: AuthUser | null;
  /** True until the first /api/auth/me check finishes. */
  loading: boolean;
  /** False when the server database is not configured or /api/auth/me was unreachable. */
  storageConfigured: boolean;
  refresh: () => Promise<void>;
  register: (email: string, password: string) => Promise<AuthResult>;
  login: (email: string, password: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
}

const NETWORK_ERROR = '网络不可用，请稍后重试';

const AuthContext = createContext<AuthContextValue | null>(null);

type RequestResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function request<T>(path: string, init: RequestInit = {}): Promise<RequestResult<T>> {
  try {
    const res = await fetch(path, {
      cache: 'no-store',
      ...init,
      headers: init.body ? { 'content-type': 'application/json' } : init.headers,
    });
    const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
    if (!res.ok) return { ok: false, error: data?.error || `请求失败（${res.status}）` };
    return { ok: true, data: data as T };
  } catch {
    return { ok: false, error: NETWORK_ERROR };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [storageConfigured, setStorageConfigured] = useState(false);

  const refresh = useCallback(async () => {
    const result = await request<{ user: AuthUser | null; storageConfigured: boolean }>('/api/auth/me');
    if (result.ok) {
      setUser(result.data.user ?? null);
      setStorageConfigured(result.data.storageConfigured === true);
    } else {
      setUser(null);
      setStorageConfigured(false);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const submit = useCallback(async (path: string, email: string, password: string): Promise<AuthResult> => {
    const result = await request<{ user: AuthUser }>(path, {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (!result.ok) return result;
    setUser(result.data.user);
    setStorageConfigured(true);
    return { ok: true };
  }, []);

  const register = useCallback(
    (email: string, password: string) => submit('/api/auth/register', email, password),
    [submit],
  );
  const login = useCallback(
    (email: string, password: string) => submit('/api/auth/login', email, password),
    [submit],
  );

  const logout = useCallback(async () => {
    const result = await request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
    // On failure the session cookie may still be valid, so ask the server instead of guessing.
    if (result.ok) setUser(null);
    else await refresh();
  }, [refresh]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, storageConfigured, refresh, register, login, logout }),
    [user, loading, storageConfigured, refresh, register, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
