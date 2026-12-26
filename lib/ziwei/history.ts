import { useCallback, useEffect, useRef, useState } from 'react';
import type { BirthFormState } from '@/components/BirthForm';
import { useAuth } from '@/components/AuthProvider';
import { chartDedupeKey, chartLabel, normalizeBirthForm, type StoredChart } from './chart-record';

export type HistoryEntry = StoredChart;
export type HistoryStorage = 'server' | 'local';

/** Guest charts. Also the pre-account history key, so existing browsers keep their data. */
export const HISTORY_STORAGE_KEY = 'ziwei_history';
export const HISTORY_MAX_ENTRIES = 10;
/** Per-account queue of charts not yet confirmed by the server. */
const PENDING_KEY_PREFIX = 'ziwei_history_pending:';

const GUEST_SCOPE = 'guest';
const USER_SCOPE_PREFIX = 'user:';
const NETWORK_ERROR = '网络不可用，请稍后重试';
const OFFLINE_SAVED = '网络不可用，命盘已保存在本机，联网后自动同步';

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    cache: 'no-store',
    ...init,
    headers: init.body ? { 'content-type': 'application/json' } : undefined,
  });
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok) throw new ApiError(res.status, data?.error || `请求失败（${res.status}）`);
  return data as T;
}

function describeError(err: unknown): string {
  return err instanceof ApiError ? err.message : NETWORK_ERROR;
}

function parseEntries(raw: string | null): HistoryEntry[] {
  if (!raw) return [];
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(parsed)) return [];
  const entries: HistoryEntry[] = [];
  for (const item of parsed as unknown[]) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const form = normalizeBirthForm(r.form);
    if (!form || typeof r.id !== 'string' || typeof r.label !== 'string') continue;
    entries.push({ id: r.id, label: r.label, form, savedAt: typeof r.savedAt === 'number' ? r.savedAt : 0 });
  }
  return entries;
}

function readStored(key: string): HistoryEntry[] {
  try { return parseEntries(localStorage.getItem(key)); } catch { return []; }
}

function writeStored(key: string, entries: HistoryEntry[]): void {
  try { localStorage.setItem(key, JSON.stringify(entries)); } catch { /* localStorage 不可用时静默失败 */ }
}


export function readHistory(): HistoryEntry[] {
  return readStored(HISTORY_STORAGE_KEY);
}

export function writeHistory(entries: HistoryEntry[]): void {
  writeStored(HISTORY_STORAGE_KEY, entries);
}

export function readPendingHistory(userId: string): HistoryEntry[] {
  return readStored(`${PENDING_KEY_PREFIX}${userId}`);
}

function writePendingHistory(userId: string, entries: HistoryEntry[]): void {
  writeStored(`${PENDING_KEY_PREFIX}${userId}`, entries);
}

/** Removes browser-side charts (guest and unsynced). Account charts on the server are not touched. */
export function clearLocalHistory(): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key === HISTORY_STORAGE_KEY || key.startsWith(PENDING_KEY_PREFIX))) keys.push(key);
    }
    keys.forEach((key) => localStorage.removeItem(key));
  } catch { /* storage unavailable: nothing to remove */ }
}

/** Same birth data + gender = same chart. The first entry in the list wins. */
function dedupeEntries(entries: HistoryEntry[], max = Infinity): HistoryEntry[] {
  const seen = new Set<string>();
  const out: HistoryEntry[] = [];
  for (const entry of entries) {
    const key = chartDedupeKey(entry.form);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(entry);
    if (out.length >= max) break;
  }
  return out;
}

function makeLocalEntry(form: BirthFormState, savedAt: number): HistoryEntry {
  return {
    id: `local-${savedAt}-${Math.random().toString(36).slice(2, 8)}`,
    label: chartLabel(form),
    form,
    savedAt,
  };
}

interface SyncResult {
  entries: HistoryEntry[];
  storage: HistoryStorage;
  error: string | null;
}

/**
 * Uploads this account's pending charts, then returns the server list merged with any still pending.
 * Guest charts in the legacy key move into the account's pending queue first, so a failed upload
 * cannot leak them to another account later used in this browser.
 */
async function syncAccount(userId: string): Promise<SyncResult> {
  const legacy = readHistory();
  let pending = readPendingHistory(userId);
  if (legacy.length > 0) {
    pending = dedupeEntries([...pending, ...legacy]);
    writePendingHistory(userId, pending);
    try { localStorage.removeItem(HISTORY_STORAGE_KEY); } catch { /* ignore */ }
  }

  // The server dedupes by birth data, so retrying an upload is safe.
  let error: string | null = null;
  const remaining: HistoryEntry[] = [];
  for (let i = 0; i < pending.length; i++) {
    const entry = pending[i];
    try {
      await api<{ chart: StoredChart }>('/api/charts', {
        method: 'POST',
        body: JSON.stringify({ form: entry.form, savedAt: entry.savedAt }),
      });
    } catch (err) {
      error = describeError(err);
      remaining.push(entry);
      // Auth, rate-limit, and server errors may clear up later, so keep the rest queued.
      if (!(err instanceof ApiError) || err.status === 401 || err.status === 429 || err.status >= 500) {
        remaining.push(...pending.slice(i + 1));
        break;
      }
    }
  }
  writePendingHistory(userId, remaining);

  try {
    const { charts } = await api<{ charts: StoredChart[] }>('/api/charts');
    const serverKeys = new Set(charts.map((chart) => chartDedupeKey(chart.form)));
    const merged = [...charts, ...remaining.filter((e) => !serverKeys.has(chartDedupeKey(e.form)))];
    return {
      entries: merged.sort((a, b) => b.savedAt - a.savedAt),
      storage: 'server',
      error,
    };
  } catch (err) {
    return { entries: dedupeEntries(remaining), storage: 'local', error: error ?? describeError(err) };
  }
}

interface HistoryState {
  scope: string;
  entries: HistoryEntry[];
  loading: boolean;
  error: string | null;
  storage: HistoryStorage;
}

/**
 * Chart history for the current viewer. Guests use browser storage. Logged-in users use the server,
 * with browser storage only for charts that have not reached the server yet.
 */
export function useHistory() {
  const { user, loading: authLoading } = useAuth();
  const scope = authLoading ? null : user ? `${USER_SCOPE_PREFIX}${user.id}` : GUEST_SCOPE;

  const [state, setState] = useState<HistoryState>({
    scope: '',
    entries: [],
    loading: true,
    error: null,
    storage: 'local',
  });
  // Tracks the viewer across async work so results for an old account are dropped.
  const scopeRef = useRef<string | null>(null);

  const patch = useCallback((scopeValue: string, update: (s: HistoryState) => Partial<HistoryState>) => {
    setState((prev) => (prev.scope === scopeValue ? { ...prev, ...update(prev) } : prev));
  }, []);

  const load = useCallback(async (target: string) => {
    if (target === GUEST_SCOPE) {
      setState({ scope: target, entries: readHistory(), loading: false, error: null, storage: 'local' });
      return;
    }
    // Keep the visible list while refreshing the same account.
    setState((prev) => {
      const same = prev.scope === target;
      return { scope: target, entries: same ? prev.entries : [], loading: true, error: null, storage: same ? prev.storage : 'local' };
    });
    const result = await syncAccount(target.slice(USER_SCOPE_PREFIX.length));
    if (scopeRef.current !== target) return;
    setState({ scope: target, entries: result.entries, loading: false, error: result.error, storage: result.storage });
  }, []);

  useEffect(() => {
    if (scope === null) return;
    scopeRef.current = scope;
    void load(scope);
    if (scope !== GUEST_SCOPE) return;
    const onStorage = (event: StorageEvent) => {
      if (event.key === HISTORY_STORAGE_KEY || event.key === null) void load(GUEST_SCOPE);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [scope, load]);

  const refresh = useCallback(async () => {
    const target = scopeRef.current;
    if (target) await load(target);
  }, [load]);

  const save = useCallback(async (form: BirthFormState): Promise<void> => {
    const target = scopeRef.current;
    if (!target) return;

    if (target === GUEST_SCOPE) {
      const next = dedupeEntries([makeLocalEntry(form, Date.now()), ...readHistory()], HISTORY_MAX_ENTRIES);
      writeHistory(next);
      patch(target, () => ({ entries: next, error: null }));
      return;
    }

    const userId = target.slice(USER_SCOPE_PREFIX.length);
    const entry = makeLocalEntry(form, Date.now());
    const key = chartDedupeKey(form);
    // Persist before the network call so a closed tab cannot lose the chart.
    writePendingHistory(userId, dedupeEntries([entry, ...readPendingHistory(userId)]));
    patch(target, (s) => ({ entries: [entry, ...s.entries.filter((e) => chartDedupeKey(e.form) !== key)] }));

    try {
      const { chart } = await api<{ chart: StoredChart }>('/api/charts', {
        method: 'POST',
        body: JSON.stringify({ form, savedAt: entry.savedAt }),
      });
      writePendingHistory(userId, readPendingHistory(userId).filter((e) => e.id !== entry.id));
      patch(target, (s) => ({
        entries: dedupeEntries([chart, ...s.entries.filter((e) => e.id !== entry.id)]),
        error: null,
        storage: 'server',
      }));
    } catch (err) {
      if (!(err instanceof ApiError)) {
        // Offline: the chart stays pending and syncs on the next load.
        patch(target, () => ({ error: OFFLINE_SAVED, storage: 'local' }));
        return;
      }
      // The server rejected the chart. Drop the optimistic copy and reload the server list.
      writePendingHistory(userId, readPendingHistory(userId).filter((e) => e.id !== entry.id));
      await load(target);
      if (scopeRef.current === target) patch(target, () => ({ error: err.message }));
    }
  }, [load, patch]);

  const remove = useCallback(async (id: string): Promise<void> => {
    const target = scopeRef.current;
    if (!target) return;

    if (target === GUEST_SCOPE) {
      const next = readHistory().filter((e) => e.id !== id);
      writeHistory(next);
      patch(target, () => ({ entries: next, error: null }));
      return;
    }

    const userId = target.slice(USER_SCOPE_PREFIX.length);
    if (readPendingHistory(userId).some((e) => e.id === id)) {
      writePendingHistory(userId, readPendingHistory(userId).filter((e) => e.id !== id));
      patch(target, (s) => ({ entries: s.entries.filter((e) => e.id !== id), error: null }));
      return;
    }

    try {
      await api<{ ok: boolean }>(`/api/charts/${encodeURIComponent(id)}`, { method: 'DELETE' });
      patch(target, (s) => ({ entries: s.entries.filter((e) => e.id !== id), error: null }));
    } catch (err) {
      patch(target, () => ({ error: describeError(err) }));
    }
  }, [patch]);

  // Hide state from a previous viewer until the effect for the current one has run.
  const current = scope !== null && state.scope === scope;
  return {
    history: current ? state.entries : [],
    loading: !current || state.loading,
    error: current ? state.error : null,
    storage: current ? state.storage : 'local' as HistoryStorage,
    save,
    remove,
    refresh,
  };
}
