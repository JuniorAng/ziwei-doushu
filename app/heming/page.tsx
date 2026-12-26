'use client';
import { useState, useCallback, useRef } from 'react';
import BirthForm, { type BirthFormState } from '@/components/BirthForm';
import { formToBirthInfo } from '@/lib/ziwei/share';
import { generateChart as buildChart } from '@/lib/ziwei/algorithm';
import type { BirthInfo, ZiweiChart } from '@/lib/ziwei/types';
import Icon from '@/components/pwa/Icon';

// 服务端错误统一为 {error} JSON；只有无 JSON 错误体的 404 才视为接口缺失
class ApiRequestError extends Error {
  missing: boolean;
  constructor(message: string, missing = false) {
    super(message);
    this.missing = missing;
  }
}

async function toApiError(res: Response): Promise<ApiRequestError> {
  const body: unknown = await res.json().catch(() => null);
  if (body && typeof body === 'object' && 'error' in body && typeof body.error === 'string' && body.error) {
    return new ApiRequestError(body.error);
  }
  if (res.status === 404) return new ApiRequestError('api-missing', true);
  return new ApiRequestError(`请求失败（HTTP ${res.status}）`);
}

const BRANCH_NAMES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

// ─── AiContent 渲染器（与 InsightPanel 一致）────────────────
function AiContent({ text, streaming }: { text: string; streaming?: boolean }) {
  const lines = text.split('\n');
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
      {lines.map((line, i) => {
        const sectionMatch = line.match(/^\*\*【(.+?)】\*\*$/);
        if (sectionMatch) {
          return (
            <div key={i} style={{ paddingTop: i === 0 ? 0 : '14px', paddingBottom: '4px' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--ac)', letterSpacing: '0.04em' }}>
                【{sectionMatch[1]}】
              </span>
            </div>
          );
        }
        if (line.trim() === '') return <div key={i} style={{ height: '4px' }} />;
        const parts = line.split(/\*\*(.+?)\*\*/);
        return (
          <div key={i} style={{ fontSize: '13px', lineHeight: 1.75, color: 'var(--tx-2)' }}>
            {parts.map((part, j) =>
              j % 2 === 0
                ? part
                : <strong key={j} style={{ fontWeight: 500, color: 'var(--tx-0)' }}>{part}</strong>
            )}
          </div>
        );
      })}
      {streaming && (
        <span style={{
          display: 'inline-block', width: '7px', height: '13px',
          background: 'var(--ac)', opacity: 0.5, borderRadius: '2px',
          animation: 'pulse 1s ease-in-out infinite',
          verticalAlign: 'middle', marginLeft: '2px',
        }} />
      )}
    </div>
  );
}

// ─── 本地双盘对照摘要（纯本地数据，不依赖后端）────────────────
function describePerson(chart: ZiweiChart) {
  const info = chart.birthInfo;
  const mingPalace = chart.palaces.find(p => p.branch === chart.mingGongBranch);
  const majors = mingPalace?.stars.filter(s => s.type === 'major').map(s => s.name) ?? [];
  const mingStars = majors.length > 0
    ? majors.join('、')
    : mingPalace?.isEmpty
      ? `空宫，借${mingPalace.borrowedFromName ?? '对宫'}`
      : '—';
  const da = chart.daXians[chart.currentDaXianIndex];
  const daText = da ? `${da.startAge}–${da.endAge}岁 · ${da.palaceName}` : '—';
  const siHua = chart.palaces.flatMap(p =>
    p.stars.filter(s => s.siHua).map(s => `${s.siHua}${s.name}·${p.name}`)
  );
  return {
    birth: `${info.year}年${info.month}月${info.day}日 ${BRANCH_NAMES[info.hour] ?? ''}时 · ${info.gender === 'male' ? '男' : '女'}`,
    mingStars,
    wuxingJu: chart.wuxingJuName,
    daText,
    siHua: siHua.length > 0 ? siHua.join('  ') : '—',
  };
}

function ChartSummary({ chartA, chartB }: { chartA: ZiweiChart; chartB: ZiweiChart }) {
  const people = [
    { label: '甲方 — A', data: describePerson(chartA) },
    { label: '乙方 — B', data: describePerson(chartB) },
  ];
  const rows: { key: 'birth' | 'mingStars' | 'wuxingJu' | 'daText' | 'siHua'; title: string }[] = [
    { key: 'birth', title: '出生' },
    { key: 'mingStars', title: '命宫主星' },
    { key: 'wuxingJu', title: '五行局' },
    { key: 'daText', title: '当前大限' },
    { key: 'siHua', title: '生年四化' },
  ];
  return (
    <section className="pwa-card" style={{ padding: '16px', marginBottom: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '12px' }}>
        <h2 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--tx-0)', margin: 0 }}>本地双盘对照</h2>
        <span className="pwa-pill pwa-pill-lock">离线可用</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: '8px', fontSize: '12px', lineHeight: 1.6 }}>
        <div className="pwa-muted" />
        {people.map(p => (
          <div key={p.label} style={{ color: 'var(--ac)', fontWeight: 600 }}>{p.label}</div>
        ))}
        {rows.map(row => (
          <div key={row.key} style={{ display: 'contents' }}>
            <div className="pwa-muted" style={{ paddingTop: '2px' }}>{row.title}</div>
            {people.map(p => (
              <div key={p.label + row.key} style={{ color: 'var(--tx-1)', wordBreak: 'break-all', borderTop: '1px solid var(--bdr)', paddingTop: '6px' }}>
                {p.data[row.key]}
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

export default function HemingPage() {
  // ─── 双方命盘状态 ─────────────────────────────────────────
  const [chartA, setChartA] = useState<ZiweiChart | null>(null);
  const [chartB, setChartB] = useState<ZiweiChart | null>(null);
  // 双方表单状态由 BirthForm onFormSave 同步到此处，统一按钮触发起盘
  const [formA, setFormA] = useState<BirthFormState | null>(null);
  const [formB, setFormB] = useState<BirthFormState | null>(null);

  // ─── AI 合盘分析状态 ─────────────────────────────────────
  const [analysis, setAnalysis] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [question, setQuestion] = useState('');
  // 接口缺失（404 且无服务端错误体）单独说明；其余显示服务端返回的 error
  const [analysisError, setAnalysisError] = useState<{ missing: boolean; message: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const analysisRef = useRef<HTMLDivElement>(null);

  // ─── 起盘（单次调用，返回 chart 给统一流程使用）──────────
  // 开源版不含后端 /api/generate：直接用本仓库的排盘引擎在浏览器里起盘
  const generateChart = useCallback(async (info: BirthInfo): Promise<ZiweiChart | null> => {
    try {
      return buildChart(info);
    } catch {
      return null;
    }
  }, []);

  // 表单是否填齐
  const isFormReady = (f: BirthFormState | null): boolean =>
    !!(f && f.year && f.month && f.day && f.gender && (f.unknownTime || (f.clockHour !== '' && f.clockMinute !== '')));

  // ─── 统一入口：起盘 + 合盘分析 ─────────────────────────────
  const runAnalysis = useCallback(async (q?: string) => {
    setFormError(null);
    if (!isFormReady(formA) || !isFormReady(formB)) {
      setFormError('请先填写双方完整出生信息');
      return;
    }
    setAnalyzing(true);
    setAnalysis('');
    setAnalysisError(null);

    try {
      // 每次按当前表单起盘，避免编辑出生信息后复用旧盘。
      const [cA, cB] = await Promise.all([
        generateChart(formToBirthInfo(formA!)),
        generateChart(formToBirthInfo(formB!)),
      ]);
      if (!cA || !cB) {
        setAnalysisError({ missing: false, message: '命盘生成失败，请检查出生信息后重试。' });
        setAnalyzing(false);
        return;
      }
      setChartA(cA);
      setChartB(cB);

      const res = await fetch('/api/heming', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chartA: cA, chartB: cB, question: q ?? undefined }),
      });
      if (!res.ok) throw await toApiError(res);
      if (!res.body) throw new ApiRequestError('无响应流');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let text = '';
      let pendingLine = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        pendingLine += decoder.decode(value, { stream: true });
        const lines = pendingLine.split('\n');
        pendingLine = lines.pop() ?? '';
        for (const rawLine of lines) {
          const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine;
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6);
          if (data === '[DONE]') break;
          try {
            const delta = JSON.parse(data).delta?.text ?? '';
            text += delta;
            setAnalysis(text);
          } catch { /* skip */ }
        }
      }
    } catch (e) {
      const offline = typeof navigator !== 'undefined' && !navigator.onLine;
      if (e instanceof ApiRequestError) setAnalysisError({ missing: e.missing, message: e.message });
      else if (offline || e instanceof TypeError) setAnalysisError({ missing: false, message: '离线模式：合盘分析需联网。排盘与本地数据不受影响。' });
      else setAnalysisError({ missing: false, message: '分析暂时不可用，请重试。' });
    } finally {
      setAnalyzing(false);
    }
  }, [formA, formB, generateChart]);

  const cardStyle = {
    background: 'var(--bg-card)',
    border: '1px solid var(--bdr)',
    borderRadius: '16px',
    padding: '16px',
  };

  const labelStyle = {
    fontSize: '9px', fontWeight: 600, letterSpacing: '0.18em', color: 'var(--ac)',
    marginBottom: '8px', display: 'block',
  };

  return (
    <div className="pwa-page">
      {/* 页头 */}
      <header className="pwa-page-head">
        <div>
          <p className="pwa-kicker">合盘 · 双人盘对照</p>
          <h1 className="pwa-title">合盘</h1>
          <p className="pwa-sub">感情·合伙·亲子·朋友</p>
        </div>
        <span className="pwa-pill pwa-pill-gold">本地起盘</span>
      </header>

      {/* 双方表单：移动端上下堆叠，md 起并排 */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2" style={{ marginBottom: '16px' }}>
        <section style={cardStyle}>
          <span style={labelStyle}>甲方 — A</span>
          <BirthForm
            hideSubmit
            onSubmit={() => {}}
            onFormSave={setFormA}
          />
        </section>

        <section style={cardStyle}>
          <span style={labelStyle}>乙方 — B</span>
          <BirthForm
            hideSubmit
            onSubmit={() => {}}
            onFormSave={setFormB}
          />
        </section>
      </div>

      {/* 本地双盘对照：起盘后即显示，不依赖后端 */}
      {chartA && chartB && <ChartSummary chartA={chartA} chartB={chartB} />}

      {/* AI 深度分析入口 */}
      <div className="pwa-notice pwa-notice-gold" style={{ marginBottom: '12px' }}>
        <Icon name="info" size={14} />
        <span>AI 深度合盘由已配置的 AI 模型生成（需联网），本地双盘对照离线可用。</span>
      </div>

      <div ref={analysisRef} className="pwa-card" style={{
        minHeight: '260px',
        padding: '20px 16px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: (!analysis && !analyzing) ? 'center' : 'flex-start',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
          <span style={{ color: 'var(--ac)', opacity: 0.6 }}>◉</span>
          <span style={{ fontSize: '11px', letterSpacing: '0.2em', color: 'var(--tx-3)' }}>合盘分析 · HEMING</span>
        </div>

        {/* 状态分支 */}
        {!analysis && !analyzing && (
          <div style={{ textAlign: 'center', padding: '8px 0' }}>
            <div className="pwa-sub" style={{ marginBottom: '16px' }}>
              填好双方出生信息后，点击下方按钮<br />
              AI 将基于倪海厦体系深度分析两人缘分匹配度
            </div>
            <button
              type="button"
              onClick={() => runAnalysis()}
              className="pwa-btn pwa-btn-gold pwa-btn-block"
              style={{ minHeight: '44px', maxWidth: '280px', margin: '0 auto' }}
            >
              开始合盘分析
            </button>
            {formError && (
              <div className="pwa-notice" style={{ marginTop: '16px', color: '#dc2626' }}>
                {formError}
              </div>
            )}
          </div>
        )}

        {analyzing && !analysis && (
          <div className="pwa-muted" role="status" aria-live="polite" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '32px 0', fontSize: '13px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span
                className="inline-block w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin"
                style={{ color: 'var(--ac)' }}
              />
              <span>AI 模型正在思考…</span>
            </div>
            <span style={{ fontSize: '11px' }}>正在对比双方命盘，请稍候</span>
          </div>
        )}

        {analysis && <AiContent text={analysis} streaming={analyzing} />}

        {analysisError && (
          <div className="pwa-notice" style={{ marginTop: '12px' }}>
            {analysisError.missing
              ? <span>AI 合盘接口不可用（/api/heming 返回 404）。两人的命盘可以分别到<a href="/chart" className="pwa-text-link">排盘页</a>查看。</span>
              : <span>{analysisError.message}</span>}
          </div>
        )}
      </div>

      {/* 针对合盘的追问（仅分析完成后显示） */}
      {analysis && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '16px' }}>
          <div className="pwa-muted" style={{ fontSize: '11px', letterSpacing: '0.2em' }}>
            针对此次合盘继续追问
          </div>

          {/* 快捷问题 */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[
              '感情匹配度如何？',
              '适合合伙创业吗？',
              '两人结婚是否合适？',
              '哪方面最容易产生矛盾？',
              '财运是否互补？',
            ].map(q => (
              <button
                key={q}
                type="button"
                onClick={() => { setQuestion(q); runAnalysis(q); }}
                disabled={analyzing}
                className="pwa-btn pwa-btn-soft pwa-btn-sm"
                style={{ minHeight: '44px', opacity: analyzing ? 0.5 : 1 }}
              >
                {q}
              </button>
            ))}
          </div>

          {/* 输入框 + 追问按钮 */}
          <div style={{ display: 'flex', gap: '8px' }}>
            <input
              type="text"
              value={question}
              onChange={e => setQuestion(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !analyzing) runAnalysis(question || undefined); }}
              placeholder="继续追问，如：哪几年是两人感情关键期？"
              disabled={analyzing}
              className="pwa-input"
              style={{ flex: 1, minHeight: '44px' }}
            />
            <button
              type="button"
              onClick={() => runAnalysis(question || undefined)}
              disabled={analyzing}
              className="pwa-btn pwa-btn-gold"
              style={{ minHeight: '44px', whiteSpace: 'nowrap' }}
            >
              {analyzing ? '分析中…' : '继续追问'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
