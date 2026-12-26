'use client';
import { useEffect, useRef } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { readHistory, readPendingHistory, type HistoryEntry } from '@/lib/ziwei/history';

/**
 * 读取 URL 中的 ?id= 并回调对应命盘（仅客户端，渲染为空）。
 * 登录用户从服务器取；未登录用户从本机历史取。每个 id 只回调一次。
 */
export default function ChartEntryLoader({ onLoad }: { onLoad: (entry: HistoryEntry) => void }) {
  const { user, loading } = useAuth();
  const onLoadRef = useRef(onLoad);
  const loadedIdRef = useRef<string | null>(null);

  useEffect(() => {
    onLoadRef.current = onLoad;
  }, [onLoad]);

  useEffect(() => {
    if (loading) return;
    const id = new URLSearchParams(window.location.search).get('id');
    if (!id || loadedIdRef.current === id) return;

    const deliver = (entry: HistoryEntry) => {
      loadedIdRef.current = id;
      onLoadRef.current(entry);
    };

    if (!user) {
      const entry = readHistory().find((e) => e.id === id);
      if (entry) deliver(entry);
      return;
    }

    // Charts saved offline are still local until they sync.
    const pending = readPendingHistory(user.id).find((e) => e.id === id);
    if (pending) {
      deliver(pending);
      return;
    }

    let cancelled = false;
    fetch(`/api/charts/${encodeURIComponent(id)}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { chart?: HistoryEntry } | null) => {
        if (!cancelled && data?.chart) deliver(data.chart);
      })
      .catch(() => { /* 网络失败时保持空白，不打断页面 */ });
    return () => { cancelled = true; };
  }, [loading, user]);

  return null;
}
