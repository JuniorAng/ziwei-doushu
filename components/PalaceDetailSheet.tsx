'use client';
import { useEffect } from 'react';
import type { Palace, Star } from '@/lib/ziwei/types';
import Icon from '@/components/pwa/Icon';

interface PalaceDetailSheetProps {
  palace: Palace;
  onClose: () => void;
  onReadInsight: (palace: Palace) => void;
}

const SIHUA_CLASS: Record<string, string> = {
  禄: 'pwa-pill-gold',
  权: 'pwa-pill-blue',
  科: 'pwa-pill',
  忌: 'pwa-pill-lock',
};

function starLabel(star: Star): string {
  const bright = star.brightnessRaw ? ` · ${star.brightnessRaw}` : '';
  return `${star.name}${bright}`;
}

export default function PalaceDetailSheet({ palace, onClose, onReadInsight }: PalaceDetailSheetProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const majorStars = palace.stars.filter((s) => s.type === 'major');
  const otherStars = palace.stars.filter((s) => s.type !== 'major');

  const readInsight = () => {
    onClose();
    onReadInsight(palace);
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center" role="presentation">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="palace-sheet-title"
        className="pwa-card relative w-full max-w-md max-h-[85dvh] overflow-y-auto overflow-x-hidden rounded-b-none p-5 sm:rounded-2xl"
        style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))', background: 'var(--bg-1)' }}
      >
        <div className="pwa-page-head">
          <div>
            <p className="pwa-kicker">{palace.isMingGong ? '命宫' : palace.isShenGong ? '身宫' : '宫位详情'}</p>
            <h2 id="palace-sheet-title" className="pwa-title text-xl">{palace.name}</h2>
          </div>
          <button type="button" className="pwa-btn pwa-btn-ghost pwa-btn-sm" onClick={onClose} aria-label="关闭宫位详情">
            <Icon name="close" size={16} />
          </button>
        </div>

        {palace.isEmpty && (
          <p className="pwa-sub mb-3">
            空宫，无主星。借对宫{palace.borrowedFromName ? `【${palace.borrowedFromName}】` : ''}的主星
            {palace.borrowedStars?.length ? `：${palace.borrowedStars.join('、')}` : ''}。
          </p>
        )}

        <section className="mb-4">
          <h3 className="pwa-kicker mb-2">主星</h3>
          {majorStars.length === 0 ? (
            <p className="pwa-sub">本宫无主星。</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {majorStars.map((s) => (
                <li key={s.name} className="pwa-pill pwa-pill-gold">
                  {starLabel(s)}
                  {s.siHua && <span className={`pwa-pill ${SIHUA_CLASS[s.siHua] ?? ''}`}>化{s.siHua}</span>}
                </li>
              ))}
            </ul>
          )}
        </section>

        {otherStars.length > 0 && (
          <section className="mb-4">
            <h3 className="pwa-kicker mb-2">其他星曜</h3>
            <ul className="flex flex-wrap gap-2">
              {otherStars.map((s) => (
                <li key={s.name} className="pwa-pill">
                  {starLabel(s)}
                  {s.siHua && <span className={`pwa-pill ${SIHUA_CLASS[s.siHua] ?? ''}`}>化{s.siHua}</span>}
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="pwa-notice mb-4 text-xs">
          <Icon name="info" size={14} />
          <span>三方四正：本宫、对宫与两个三合宫。点击命盘宫位可高亮对应的三方四正。</span>
        </p>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button type="button" className="pwa-btn pwa-btn-gold pwa-btn-block min-w-0" onClick={readInsight}>
            看本宫解读
          </button>
          <a href="/knowledge" className="pwa-btn pwa-btn-soft pwa-btn-block min-w-0">
            相关知识
          </a>
        </div>
      </div>
    </div>
  );
}
