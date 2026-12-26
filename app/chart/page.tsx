'use client';
import { useState } from 'react';
import BirthForm, { type BirthFormState } from '@/components/BirthForm';
import ChartBoard from '@/components/ChartBoard';
import ChartEntryLoader from '@/components/ChartEntryLoader';
import InsightPanel from '@/components/InsightPanel';
import PalaceDetailSheet from '@/components/PalaceDetailSheet';
import Icon from '@/components/pwa/Icon';
import { generateChart } from '@/lib/ziwei/algorithm';
import { formToBirthInfo } from '@/lib/ziwei/share';
import { BRANCHES } from '@/lib/ziwei/constants';
import { useHistory, type HistoryEntry } from '@/lib/ziwei/history';
import { useAuth } from '@/components/AuthProvider';
import type { BirthInfo, ZiweiChart, Palace } from '@/lib/ziwei/types';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * 命盘页：排盘引擎在浏览器本地运行，不需要后端。
 * 未起盘时显示出生信息表单；起盘后显示命盘、宫位详情与解读面板。
 */
export default function ChartPage() {
  const [chart, setChart] = useState<ZiweiChart | null>(null);
  const [selectedPalace, setSelectedPalace] = useState<Palace | null>(null);
  const [palaceInsightRequest, setPalaceInsightRequest] = useState<{ palace: Palace } | null>(null);
  const { save } = useHistory();
  const { user } = useAuth();
  // 表单最近一次同步的数据（BirthForm 在提交前通过 onFormSave 推送）。
  const [latestForm] = useState<{ current: BirthFormState | null }>(() => ({ current: null }));

  const loadEntry = (entry: HistoryEntry) => {
    try {
      setChart(generateChart(formToBirthInfo(entry.form)));
      setSelectedPalace(null);
      setPalaceInsightRequest(null);
    } catch {
      /* 损坏的历史记录不阻塞新建命盘 */
    }
  };

  const handleSubmit = (info: BirthInfo) => {
    if (latestForm.current) void save(latestForm.current);
    setChart(generateChart(info));
    setSelectedPalace(null);
    setPalaceInsightRequest(null);
  };

  const resetChart = () => {
    setChart(null);
    setSelectedPalace(null);
    setPalaceInsightRequest(null);
    window.history.replaceState(null, '', '/chart');
  };

  const readPalaceInsight = (palace: Palace) => {
    setPalaceInsightRequest({ palace });
    window.requestAnimationFrame(() => {
      document.getElementById('insight-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  // ── 未起盘：出生信息表单 ──
  if (!chart) {
    return (
      <div className="pwa-page">
        <ChartEntryLoader onLoad={loadEntry} />
        <header className="pwa-page-head">
          <div>
            <p className="pwa-kicker">NEW CHART</p>
            <h1 className="pwa-title">新建命盘</h1>
            <p className="pwa-sub">
              {user ? '出生信息用于本地排盘，命盘会自动保存到你的账号。' : '出生信息用于本地排盘；未登录时仅保存在这台设备的浏览器中。'}
            </p>
          </div>
          <a href="/home" className="pwa-btn pwa-btn-ghost pwa-btn-sm">
            <Icon name="back" size={16} />
            返回
          </a>
        </header>
        <section>
          <BirthForm
            onSubmit={handleSubmit}
            onFormSave={(data) => { latestForm.current = data; }}
          />
        </section>
      </div>
    );
  }

  // ── 已起盘：命盘 + 宫位详情 + 解读 ──
  const info = chart.birthInfo;
  const timeText = info.origInput
    ? `${info.origInput.year}.${pad(info.origInput.month)}.${pad(info.origInput.day)} ${pad(info.origInput.clockHour)}:${pad(info.origInput.clockMinute)}`
    : `${info.year}.${pad(info.month)}.${pad(info.day)} ${BRANCHES[info.hour]}时`;
  const place = [info.province, info.city].filter(Boolean).join(' ');
  const genderText = info.gender === 'male' ? '男' : '女';

  return (
    <div className="pwa-page">
      <header className="pwa-page-head">
        <div className="min-w-0">
          <p className="pwa-kicker">CHART</p>
          <h1 className="pwa-title truncate">{info.name ? `${info.name} · 命盘` : '命盘'}</h1>
          <p className="pwa-sub">
            {[timeText, place, genderText].filter(Boolean).join(' · ')}
          </p>
        </div>
        <span className="pwa-pill pwa-pill-gold shrink-0">本地计算</span>
      </header>

      <div className="mb-4 flex flex-wrap gap-2">
        <a href="/home" className="pwa-btn pwa-btn-ghost pwa-btn-sm">
          <Icon name="back" size={16} />
          返回首页
        </a>
        <button type="button" className="pwa-btn pwa-btn-soft pwa-btn-sm" onClick={resetChart}>
          <Icon name="plus" size={16} />
          重新起盘
        </button>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
        <section className="min-w-0">
          <ChartBoard chart={chart} onPalaceSelect={setSelectedPalace} />
        </section>
        <section id="insight-panel" className="min-w-0">
          <InsightPanel chart={chart} palaceInsightRequest={palaceInsightRequest} />
        </section>
      </div>

      {selectedPalace && (
        <PalaceDetailSheet
          palace={selectedPalace}
          onClose={() => setSelectedPalace(null)}
          onReadInsight={readPalaceInsight}
        />
      )}
    </div>
  );
}
