'use client';

/**
 * 知识库主星筛选 — client component
 *
 * 服务端传入已渲染所需的最小数据，仅做本地过滤，不发请求。
 */

import { useMemo, useState } from 'react';
import Link from 'next/link';

export interface KnowledgeTopic {
  slug: string;
  label: string;
  palace: string;
  href: string;
}

export interface KnowledgeStar {
  name: string;
  href: string;
  brief: string;
  topics: KnowledgeTopic[];
}

export default function KnowledgeFilter({ stars }: { stars: KnowledgeStar[] }) {
  const [q, setQ] = useState('');
  const query = q.trim();

  const visible = useMemo(() => {
    if (!query) return stars;
    return stars.filter(s =>
      s.name.includes(query) ||
      s.topics.some(t => t.label.includes(query) || t.palace.includes(query)),
    );
  }, [stars, query]);

  return (
    <>
      <div className="pwa-card" style={{ padding: '10px 12px', marginBottom: '14px' }}>
        <input
          type="search"
          className="pwa-input"
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="筛选主星、宫位或专题，如：紫微 / 命宫 / 感情"
          aria-label="筛选知识库"
        />
        {query && (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginTop: '10px', fontSize: '12px' }}>
            <span className="pwa-muted">{visible.length} 颗主星匹配</span>
            <Link href={`/library/search?q=${encodeURIComponent(query)}`} className="pwa-text-link">
              在古籍原文中搜索「{query}」→
            </Link>
          </div>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="pwa-card pwa-muted" style={{ padding: '24px', textAlign: 'center', fontSize: '13px' }}>
          没有匹配的主星或专题
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '12px' }}>
          {visible.map(star => (
            <section key={star.name} className="pwa-card" style={{ padding: '16px 16px 14px' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '12px' }}>
                {star.topics.length > 0 ? (
                  <Link href={star.href} style={{ fontSize: '20px', fontWeight: 700, color: 'var(--tx-0)', letterSpacing: '0.1em', textDecoration: 'none' }}>
                    {star.name}星
                  </Link>
                ) : (
                  <span style={{ fontSize: '20px', fontWeight: 700, color: 'var(--tx-0)', letterSpacing: '0.1em' }}>
                    {star.name}星
                  </span>
                )}
                <span className="pwa-muted" style={{ fontSize: '11px', letterSpacing: '0.12em' }}>
                  {star.topics.length > 0 ? `${star.topics.length} 专题` : '主星速览'}
                </span>
              </div>
              {star.brief && (
                <p className="pwa-sub" style={{ margin: '6px 0 10px' }}>{star.brief}</p>
              )}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {star.topics.map(t => (
                  <Link key={t.slug} href={t.href} className="pwa-pill" style={{ textDecoration: 'none' }}>
                    入{t.palace} · {t.label}
                  </Link>
                ))}
                <Link href={`/library/search?q=${encodeURIComponent(star.name)}`} className="pwa-pill pwa-pill-gold" style={{ textDecoration: 'none' }}>
                  古籍检索「{star.name}」→
                </Link>
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
