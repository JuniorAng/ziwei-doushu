/**
 * 古籍原典查询库 · 主页
 *
 * 列出所有收录古籍 + 全局搜索入口
 */

import Link from 'next/link';
import { ALL_BOOKS, TOTAL_PARAGRAPHS } from '@/lib/classics';
import LibrarySearch from './LibrarySearch';

export const metadata = {
  title: '倪师方法论 · 古籍原典库 · 紫微斗数全集 / 全书 / 骨髓赋',
  description: '紫微斗数权威古籍全文检索：《紫微斗数全集》《紫微斗数全书》《骨髓赋》倪海厦《天纪》引证来源',
};

export default function LibraryHomePage() {
  return (
    <div className="pwa-page">
      <header className="pwa-page-head">
        <div>
          <p className="pwa-kicker">CLASSICS · 古籍原典库</p>
          <h1 className="pwa-title">倪师方法论 · 古籍原典库</h1>
          <p className="pwa-sub">
            紫微斗数权威古籍全文检索。收录 {ALL_BOOKS.length} 部古籍，共 {TOTAL_PARAGRAPHS} 段精华。
          </p>
        </div>
      </header>

      <div style={{ marginBottom: '20px' }}>
        <LibrarySearch />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {ALL_BOOKS.map(book => (
          <Link
            key={book.slug}
            href={`/library/${book.slug}`}
            className="pwa-card"
            style={{ display: 'block', padding: '18px', textDecoration: 'none', color: 'inherit' }}
          >
            <div style={{ fontSize: '11px', color: 'var(--tx-3)', letterSpacing: '0.16em', marginBottom: '6px' }}>
              {book.dynasty} · {book.author.split(' ')[0]}
            </div>
            <div style={{ fontSize: '18px', fontWeight: 600, color: 'var(--tx-0)', marginBottom: '8px', letterSpacing: '0.08em' }}>
              《{book.title}》
            </div>
            <div className="pwa-sub" style={{ marginBottom: '12px' }}>
              {book.intro}
            </div>
            <div style={{ display: 'flex', gap: '10px', fontSize: '11px', color: 'var(--tx-3)' }}>
              <span>{book.chapters.length} 章节</span>
              <span aria-hidden="true">·</span>
              <span>{book.chapters.reduce((s, c) => s + c.paragraphs.length, 0)} 段精华</span>
            </div>
            <div style={{ marginTop: '12px', fontSize: '12px', color: 'var(--ac)', letterSpacing: '0.12em', fontWeight: 500 }}>
              进入查阅 →
            </div>
          </Link>
        ))}
      </div>

      <div className="pwa-notice pwa-notice-gold" style={{ marginTop: '24px', display: 'block', textAlign: 'center' }}>
        <div style={{ fontSize: '11px', color: 'var(--ac-dim)', fontWeight: 600, letterSpacing: '0.15em', marginBottom: '6px' }}>
          关于本库
        </div>
        <div className="pwa-sub">
          所收录古籍均为公版（明代刊本）。内容持续完善，未来将补全《紫微斗数全集》全本与倪海厦《天纪》引证目录。如发现任何错误请联系我们。
        </div>
      </div>
    </div>
  );
}
