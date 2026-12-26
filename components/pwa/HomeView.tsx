'use client';
import { useMemo } from 'react';
import Icon from './Icon';
import styles from './HomeMe.module.css';
import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import { useHistory, type HistoryEntry } from '@/lib/ziwei/history';
import { formToBirthInfo } from '@/lib/ziwei/share';
import { generateChart } from '@/lib/ziwei/algorithm';
import type { ZiweiChart } from '@/lib/ziwei/types';

interface ChartSummary {
  mingStars: string;
  ju: string;
  daXian: string;
}

/** Real chart facts for a saved entry. Returns null when the saved form cannot be charted. */
function summarize(entry: HistoryEntry): ChartSummary | null {
  let chart: ZiweiChart;
  try {
    chart = generateChart(formToBirthInfo(entry.form));
  } catch {
    return null;
  }
  const ming = chart.palaces.find((p) => p.isMingGong);
  const majors = ming?.stars.filter((s) => s.type === 'major').map((s) => s.name) ?? [];
  const current = chart.daXians[chart.currentDaXianIndex];
  return {
    mingStars: majors.length > 0 ? majors.join(' ') : '空宫',
    ju: chart.wuxingJuName,
    daXian: current ? current.palaceName : '',
  };
}

function formatBirth(entry: HistoryEntry): string {
  const f = entry.form;
  const date = `${f.year}.${f.month.padStart(2, '0')}.${f.day.padStart(2, '0')}`;
  const time = f.unknownTime ? '时辰未知' : `${f.clockHour.padStart(2, '0')}:${f.clockMinute.padStart(2, '0')}`;
  const place = f.city || f.province || '';
  const gender = f.gender === 'male' ? '男' : '女';
  return [date, time, place, gender].filter(Boolean).join(' · ');
}

function SavedChartRow({
  entry,
  summary,
  onRemove,
}: {
  entry: HistoryEntry;
  summary: ChartSummary | null;
  onRemove: (id: string) => void;
}) {
  const name = entry.form.name || '未命名';
  return (
    <li className={styles.chartRow}>
      <a href={`/chart?id=${encodeURIComponent(entry.id)}`} className={styles.chartCard}>
        <span className={styles.chartMini}>
          <Icon name="chart" size={20} />
        </span>
        <span className={styles.chartBody}>
          <strong className={styles.chartName}>{name}</strong>
          <span className={styles.chartMeta}>{formatBirth(entry)}</span>
          {summary && (
            <span className={styles.chartTags}>
              <span>命宫 {summary.mingStars}</span>
              <span className={styles.plainTag}>{summary.ju}</span>
              {summary.daXian && <span className={styles.plainTag}>大限 {summary.daXian}</span>}
            </span>
          )}
        </span>
      </a>
      <button
        type="button"
        className={styles.deleteBtn}
        aria-label={`删除 ${name} 的命盘`}
        onClick={() => onRemove(entry.id)}
      >
        <Icon name="trash" size={18} />
      </button>
    </li>
  );
}

export default function HomeView() {
  const { user, loading: authLoading } = useAuth();
  const { history, loading, error, remove, storage } = useHistory();
  const isServer = storage === 'server' && user !== null;
  const summaries = useMemo(
    () => new Map(history.map((entry) => [entry.id, summarize(entry)])),
    [history],
  );

  return (
    <div className="pwa-page pwa-narrow-page">
      <header className="pwa-page-head">
        <div>
          <p className="pwa-kicker">ZI WEI DOU SHU · NI HAIXIA</p>
          <h1 className="pwa-title">紫微命盘</h1>
          <p className="pwa-sub">倪海厦体系 · 十二宫 · 四化飞星</p>
        </div>
        <span className="pwa-pill pwa-pill-gold">
          <span className={styles.trustDot} />
          {isServer ? '账号同步' : '本地排盘'}
        </span>
      </header>

      <section className={styles.hero} aria-labelledby="home-hero-title">
        <svg className={styles.orrery} viewBox="0 0 200 200" aria-hidden="true">
          <circle className={styles.ring} cx="100" cy="100" r="86" strokeWidth="1" strokeDasharray="2 6" />
          <circle className={styles.ringStrong} cx="100" cy="100" r="63" strokeWidth="1" />
          <circle className={styles.ring} cx="100" cy="100" r="46" strokeWidth=".8" strokeDasharray="1 4" />
          <circle className={styles.core} cx="100" cy="100" r="31" strokeWidth="1.1" />
          <g className={styles.tick} strokeWidth="1.1">
            <path d="M100 17V30M100 170V183M17 100H30M170 100H183M41.3 41.3l9.2 9.2M149.5 149.5l9.2 9.2M158.7 41.3l-9.2 9.2M50.5 149.5l-9.2 9.2" />
            <path transform="rotate(45 100 100)" d="M100 24V34M100 166V176M24 100H34M166 100H176" />
          </g>
          <path className={styles.star} d="M100 71l6 23 23 6-23 6-6 23-6-23-23-6 23-6z" />
          <circle cx="100" cy="100" r="4.5" fill="var(--ac)" />
          <circle cx="100" cy="37" r="2.2" fill="currentColor" opacity=".75" />
          <circle cx="163" cy="100" r="2.2" fill="currentColor" opacity=".55" />
          <circle cx="55" cy="145" r="2" fill="currentColor" opacity=".5" />
          <circle cx="146" cy="58" r="1.7" fill="currentColor" opacity=".65" />
        </svg>
        <h2 id="home-hero-title" className={styles.heroTitle}>输入生辰，排出命盘</h2>
        <p className={styles.heroText}>真太阳时校正 · 十二宫 · 四化飞星。命盘在本机计算，登录后同步保存到账号。</p>
        <a href="/chart" className="pwa-btn pwa-btn-gold pwa-btn-block">开始排盘</a>
        <div className={styles.trustRow}>
          <span><span className={styles.trustDot} />离线可用</span>
          <span><span className={styles.trustDot} />本地排盘</span>
          <span><span className={styles.trustDot} />{user ? '账号同步' : '可登录同步'}</span>
        </div>
      </section>

      <nav className={styles.quickRow} aria-label="快捷入口">
        <a href="/heming" className={styles.quickTile}>
          <span className={styles.quickIcon}><Icon name="heming" size={18} /></span>
          <span>
            <strong>合盘对照</strong>
            <small>感情 · 合伙 · 亲子</small>
          </span>
        </a>
        <a href="/knowledge" className={styles.quickTile}>
          <span className={styles.quickIcon}><Icon name="book" size={18} /></span>
          <span>
            <strong>典籍知识</strong>
            <small>十四主星 · 古籍</small>
          </span>
        </a>
      </nav>

      {!authLoading && (
        user ? (
          <p className={`pwa-notice ${styles.authNote}`}>
            已登录 {user.email} · {isServer ? '命盘已同步到账号' : '当前离线，命盘联网后同步'}
          </p>
        ) : (
          <p className={`pwa-notice ${styles.authNote}`}>
            <Icon name="lock" size={14} />
            <span>
              <Link href="/me" className="pwa-text-link">登录</Link>后，命盘可永久保存在服务器并跨设备同步。
              当前仅存于本机浏览器，清除浏览器数据会丢失。
            </span>
          </p>
        )
      )}

      <div className={styles.sectionHead}>
        <h2>
          最近命盘
          {history.length > 0 && <small> · {history.length} 张</small>}
        </h2>
        <small>{isServer ? '账号保存' : '本机保存'}</small>
      </div>

      {error && <p className={styles.feedback} role="alert">{error}</p>}

      {loading && history.length === 0 ? (
        <div className={`pwa-card ${styles.emptyCard}`} role="status">
          <p>正在读取命盘…</p>
        </div>
      ) : history.length === 0 ? (
        <div className={`pwa-card ${styles.emptyCard}`}>
          <Icon name="compass" size={22} />
          <strong>还没有保存的命盘</strong>
          <p>{user ? '起盘后自动保存到你的账号' : '起盘后自动出现在这里，仅存于此设备'}</p>
          <a href="/chart" className="pwa-text-link">去起盘 →</a>
        </div>
      ) : (
        <ul className={styles.chartList}>
          {history.map((entry) => (
            <SavedChartRow
              key={entry.id}
              entry={entry}
              summary={summaries.get(entry.id) ?? null}
              onRemove={remove}
            />
          ))}
        </ul>
      )}

      <p className={styles.privacyNote}>
        <Icon name="lock" size={14} />
        <span>
          {user
            ? '已登录：出生信息保存在您的账号中，仅用于排盘与同步。'
            : '出生信息只保存在这台设备的浏览器里，不会上传到服务器。'}
        </span>
      </p>
    </div>
  );
}
