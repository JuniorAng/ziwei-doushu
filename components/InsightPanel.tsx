'use client';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ZiweiChart, Palace } from '@/lib/ziwei/types';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  hidden?: boolean; // don't show user bubble for topic messages
}

interface InsightPanelProps {
  chart: ZiweiChart;
  palaceInsightRequest?: { palace: Palace } | null;
}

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

const TOPICS = [
  { key: 'overview',     label: '命格' },
  { key: 'love',        label: '感情' },
  { key: 'career',      label: '事业' },
  { key: 'wealth',      label: '财运' },
  { key: 'health',      label: '健康' },
  { key: 'personality', label: '性格' },
] as const;

const TOPIC_PROMPTS: Record<string, string> = {
  overview: `请生成命格总览，按以下结构输出：

**【命格定性】**
用一句话概括这个命盘的核心格局与命主气质。

**【主星解读】**
命宫主星的核心特质，引用倪海厦原话或观点。

**【三方四正】**
财、官、迁三宫的联动分析及整体格局。

**【当前大限】**
当下大限运势方向与最值得关注的事项。

**【优势与注意】**
命盘天赋优势，以及需要注意的风险或功课。`,

  love: `请深度分析感情婚姻运，按以下结构输出：

**【感情格局】**
一句话定性感情命格。

**【夫妻宫分析】**
夫妻宫主星、四化，以及倪海厦体系的具体解读。

**【三方联动】**
相关宫位对感情的影响。

**【当前大限感情运】**
当下10年感情走向与关键节点。

**【实际建议】**
具体可行的感情建议。`,

  career: `请深度分析事业运，按以下结构输出：

**【事业格局】**
一句话定性事业命格，宜任职或宜创业。

**【官禄宫分析】**
官禄宫主星、四化，以及倪师对这种配置的判断。

**【财帛宫联动】**
财运与事业的关系，财路来源分析。

**【当前大限事业运】**
当下10年事业走向。

**【实际建议】**
适合的方向、行业与策略。`,

  wealth: `请深度分析财运，按以下结构输出：

**【财运格局】**
一句话定性财运模式，是主动财还是被动财。

**【财帛宫分析】**
财帛宫主星、四化，财富来源与流动模式。

**【田宅宫（财库）】**
积蓄能力与不动产运势分析。

**【当前大限财运】**
当下财运走向与注意事项。

**【理财建议】**
具体的财务建议。`,

  health: `请分析健康运势，按以下结构输出：

**【疾厄宫主星】**
疾厄宫星曜与健康含义。

**【主要风险】**
结合倪海厦子午流注理论，分析主要健康隐患与需关注的部位。

**【大限健康走势】**
当下健康趋势与关键时间段。

**【预防建议】**
具体注意事项与养生方向。`,

  personality: `请深度解析性格特质，按以下结构输出：

**【命宫主星性格】**
命宫主星的核心性格特质，引用倪师原话。

**【三方性格综合】**
财、官、迁三宫对性格的影响，全貌描绘。

**【人际关系模式】**
与他人互动方式、待人处世风格。

**【优势与人生课题】**
天赋优势，以及需要面对的人生功课。`,
};

const PALACE_ROLES: Record<string, string> = {
  '命宫':   '自我、性格、先天格局',
  '兄弟宫': '兄弟关系、合伙人',
  '夫妻宫': '感情关系、婚姻状态',
  '子女宫': '子女缘分、下属关系',
  '财帛宫': '财运来源、收入方式',
  '疾厄宫': '身体健康、意外',
  '迁移宫': '外出机遇、人际格局',
  '交友宫': '朋友圈、贵人、小人',
  '官禄宫': '事业成就、社会地位',
  '田宅宫': '不动产、家庭环境',
  '福德宫': '精神享受、内心福分',
  '父母宫': '父母关系、文书契约',
};

/** Render AI markdown: **【Title】** → gold header, **bold** → strong */
function AiContent({ text, streaming }: { text: string; streaming?: boolean }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-0.5">
      {lines.map((line, i) => {
        const sectionMatch = line.match(/^\*\*【(.+?)】\*\*$/);
        if (sectionMatch) {
          return (
            <div key={i} className="pt-3 pb-0.5 first:pt-0">
              <span className="text-[11px] font-semibold tracking-wide" style={{ color: 'var(--t-gold)' }}>
                【{sectionMatch[1]}】
              </span>
            </div>
          );
        }
        if (line.trim() === '') return <div key={i} className="h-1" />;
        const parts = line.split(/\*\*(.+?)\*\*/);
        return (
          <div key={i} className="text-[11px] leading-relaxed" style={{ color: 'var(--t-text2)' }}>
            {parts.map((part, j) =>
              j % 2 === 0
                ? part
                : <strong key={j} className="font-medium" style={{ color: 'var(--t-text)' }}>{part}</strong>
            )}
          </div>
        );
      })}
      {streaming && (
        <span
          className="inline-block w-1.5 h-3 ml-0.5 animate-pulse rounded-sm align-middle"
          style={{ background: 'var(--t-gold)', opacity: 0.6 }}
        />
      )}
    </div>
  );
}

export default function InsightPanel({ chart, palaceInsightRequest }: InsightPanelProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const [activeTopic, setActiveTopic] = useState<string>('overview');
  const messagesRef = useRef<Message[]>([]); // always-current copy for closures
  const loadingRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const followRef = useRef(true);
  const touchYRef = useRef<number | null>(null);

  // Keep refs in sync
  useEffect(() => { messagesRef.current = messages; }, [messages]);
  useEffect(() => { loadingRef.current = loading; }, [loading]);

  // Follow new output only while the reader stays at the bottom.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !followRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [messages]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
    followRef.current = nearBottom;
    setAtBottom(nearBottom);
  };

  const scrollToBottom = () => {
    const el = scrollRef.current;
    if (!el) return;
    followRef.current = true;
    setAtBottom(true);
    el.scrollTop = el.scrollHeight;
  };

  // Palace analysis runs only when the reader explicitly requests it from the palace sheet.
  useEffect(() => {
    if (!palaceInsightRequest) return;
    const { palace } = palaceInsightRequest;
    const majorStars = palace.stars.filter(s => s.type === 'major');
    const starDesc = majorStars.length > 0
      ? majorStars.map(s => `${s.name}${s.siHua ? '化' + s.siHua : ''}`).join('、')
      : '空宫（借对宫）';
    const role = PALACE_ROLES[palace.name] ?? '';

    const prompt = `请重点分析【${palace.name}】（主管：${role}），该宫主星为${starDesc}，按以下结构输出：

**【宫位定性】**
${palace.name}在命盘中的意义，以及这种星曜配置的整体判断。

**【主星解读】**
主星在此宫的倪海厦体系解读，引用具体观点。

**【三方四正联动】**
三方四正宫位对此宫的影响。

**【实际建议】**
基于此宫的具体建议。`;

    sendMessage(prompt, true);
  }, [palaceInsightRequest]); // eslint-disable-line react-hooks/exhaustive-deps

  const streamResponse = async (apiMessages: { role: 'user' | 'assistant'; content: string }[]) => {
    try {
      const res = await fetch('/api/interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chart, messages: apiMessages }),
      });
      if (!res.ok) throw await toApiError(res);
      if (!res.body) throw new ApiRequestError('无响应流');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let assistantText = '';
      let pendingLine = '';

      while (true) {
        const { done, value } = await reader.read();
        pendingLine += decoder.decode(value, { stream: !done });
        const lines = pendingLine.split('\n');
        pendingLine = done ? '' : (lines.pop() ?? '');
        for (const rawLine of lines) {
          const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine;
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6);
          if (data === '[DONE]') break;
          try {
            const delta = JSON.parse(data).delta?.text ?? '';
            assistantText += delta;
            setMessages(prev => {
              const updated = [...prev];
              updated[updated.length - 1] = { role: 'assistant', content: assistantText };
              return updated;
            });
          } catch { /* skip */ }
        }
        if (done) break;
      }
    } catch (e) {
      const offline = typeof navigator !== 'undefined' && !navigator.onLine;
      const networkDown = e instanceof TypeError; // fetch 网络失败才会抛 TypeError
      const content = e instanceof ApiRequestError && e.missing
        ? 'AI 解读接口不可用（/api/interpret 返回 404）。排盘本身不需要任何 API Key。'
        : e instanceof ApiRequestError
          ? e.message
          : offline || networkDown
            ? '离线模式：AI 解读需联网。排盘与本地数据不受影响。'
            : '解读失败，请稍后重试。';
      setMessages(prev => {
        const updated = [...prev];
        const last = updated[updated.length - 1];
        if (last?.role === 'assistant' && !last.content) {
          updated[updated.length - 1] = { ...last, content };
        } else {
          updated.push({ role: 'assistant', content });
        }
        return updated;
      });
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  };

  const sendMessage = (text: string, hidden = false) => {
    if (!text.trim() || loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);

    const userMsg: Message = { role: 'user', content: text, hidden };
    // Capture current messages synchronously via ref (avoids stale closure)
    const apiMessages = [...messagesRef.current, userMsg].map(m => ({
      role: m.role,
      content: m.content,
    }));

    followRef.current = true;
    setAtBottom(true);
    // Show the thinking state immediately, before the model sends its first token.
    setMessages(prev => [...prev, userMsg, { role: 'assistant', content: '' }]);
    setInput('');
    streamResponse(apiMessages);
  };

  const handleTopicClick = (topicKey: string) => {
    if (loadingRef.current) return;
    setActiveTopic(topicKey);
    sendMessage(TOPIC_PROMPTS[topicKey], true);
  };

  const handleSend = () => {
    sendMessage(input);
  };

  return (
    <div className="flex flex-col h-[min(44rem,80dvh)] min-h-0 min-w-0 rounded-xl overflow-hidden card-glass">

      {/* ── Topic buttons ── */}
      <div className="flex-shrink-0 px-2 pt-2.5 pb-2" style={{ borderBottom: '1px solid var(--t-border)' }}>
        <div className="grid grid-cols-6 gap-1">
          {TOPICS.map(t => {
            const isActive = activeTopic === t.key;
            return (
              <button
                key={t.key}
                onClick={() => handleTopicClick(t.key)}
                disabled={loading}
                className="py-1.5 text-[10px] font-medium rounded-lg transition-all duration-150 disabled:opacity-40"
                style={{
                  background: isActive ? 'rgba(212,168,67,0.12)' : 'transparent',
                  border: `1px solid ${isActive ? 'rgba(212,168,67,0.3)' : 'var(--t-border)'}`,
                  color: isActive ? 'var(--t-gold)' : 'var(--t-faint)',
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Messages ── */}
      <div className="relative flex-1 min-h-0">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          onWheel={(e) => {
            if (e.deltaY < 0 && e.currentTarget.scrollHeight > e.currentTarget.clientHeight) {
              followRef.current = false;
              setAtBottom(false);
            }
          }}
          onTouchStart={(e) => { touchYRef.current = e.touches[0]?.clientY ?? null; }}
          onTouchMove={(e) => {
            const y = e.touches[0]?.clientY;
            if (
              touchYRef.current !== null && y !== undefined && y > touchYRef.current
              && e.currentTarget.scrollHeight > e.currentTarget.clientHeight
            ) {
              followRef.current = false;
              setAtBottom(false);
            }
            touchYRef.current = y ?? null;
          }}
          className="h-full overflow-y-auto overscroll-contain min-h-0 p-4 space-y-4"
        >

          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center px-4">
              <div className="text-4xl mb-3" style={{ color: 'var(--t-gold)', opacity: 0.14 }}>✦</div>
              <p className="text-[11px] mb-1" style={{ color: 'var(--t-text2)' }}>AI 解读按需生成</p>
              <p className="text-[10px] leading-relaxed mb-3" style={{ color: 'var(--t-faint)' }}>
                选择上方主题、输入问题，或在宫位详情中点击「看本宫解读」开始。
              </p>
              <button
                type="button"
                onClick={() => handleTopicClick('overview')}
                disabled={loading}
                className="pwa-btn pwa-btn-gold pwa-btn-sm"
              >
                生成命格总览
              </button>
            </div>
          )}

          <AnimatePresence initial={false}>
            {messages.map((msg, i) => {
              if (msg.role === 'user' && msg.hidden) return null;

              if (msg.role === 'user') {
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex justify-end"
                  >
                    <div
                      className="max-w-[85%] rounded-xl px-3 py-2 text-[11px]"
                      style={{
                        background: 'rgba(212,168,67,0.08)',
                        border: '1px solid rgba(212,168,67,0.18)',
                        color: 'var(--t-gold)',
                      }}
                    >
                      {msg.content}
                    </div>
                  </motion.div>
                );
              }

              // Assistant message
              const isLastMsg = i === messages.length - 1;
              const isPending = loading && isLastMsg;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div
                    className="text-[9px] tracking-widest mb-2 flex items-center gap-1.5"
                    style={{ color: 'var(--t-faint)' }}
                  >
                    <span style={{ color: 'var(--t-gold)', opacity: 0.4 }}>✦</span>
                    命理解读
                    {isPending && msg.content && (
                      <span className="flex items-center gap-1 text-[9px]" style={{ color: 'var(--t-gold)' }}>
                        <span
                          className="inline-block w-2 h-2 rounded-full border border-current border-t-transparent animate-spin"
                        />
                        生成中
                      </span>
                    )}
                  </div>
                  {isPending && !msg.content ? (
                    <div className="flex items-center gap-2.5 py-1" role="status" aria-live="polite">
                      <span
                        className="inline-block w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin flex-shrink-0"
                        style={{ color: 'var(--t-gold)' }}
                      />
                      <span className="space-y-0.5">
                        <span className="block text-[11px]" style={{ color: 'var(--t-text2)' }}>
                          AI 模型正在思考…
                        </span>
                        <span className="block text-[9px]" style={{ color: 'var(--t-faint)' }}>
                          正在结合命盘分析，请稍候
                        </span>
                      </span>
                    </div>
                  ) : (
                    <AiContent text={msg.content} streaming={isPending} />
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {!atBottom && (
          <button
            type="button"
            onClick={scrollToBottom}
            className="absolute left-1/2 bottom-3 z-10 -translate-x-1/2 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-medium shadow-lg transition-colors"
            style={{
              background: 'var(--t-card)',
              border: '1px solid rgba(212,168,67,0.4)',
              color: 'var(--t-gold)',
            }}
          >
            {loading && (
              <span
                className="inline-block w-1.5 h-1.5 rounded-full animate-pulse"
                style={{ background: 'var(--t-gold)' }}
              />
            )}
            {loading ? 'AI 生成中 · 回到底部' : '回到底部'}
            <span aria-hidden>↓</span>
          </button>
        )}
      </div>

      {/* ── Input ── */}
      <div className="flex-shrink-0 px-3 pb-3 pt-2" style={{ borderTop: '1px solid var(--t-border)' }}>
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
            placeholder="继续追问，如：今年适合换工作吗？"
            disabled={loading}
            className="flex-1 rounded-lg px-3 py-2 text-[11px] focus:outline-none transition-colors"
            style={{
              background: 'var(--t-card)',
              border: '1px solid var(--t-border)',
              color: 'var(--t-text)',
            }}
          />
          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="px-3 py-2 rounded-lg text-[11px] font-medium transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            style={{
              background: 'rgba(212,168,67,0.15)',
              border: '1px solid rgba(212,168,67,0.25)',
              color: 'var(--t-gold)',
            }}
          >
            {loading ? '…' : '追问'}
          </button>
        </div>
      </div>

    </div>
  );
}
