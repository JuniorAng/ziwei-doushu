'use client';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ZiweiChart } from '@/lib/ziwei/types';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatPanelProps {
  chart: ZiweiChart;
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

const PRESET_QUESTIONS = [
  '我的整体命格如何？性格特点是什么？',
  '我的感情婚姻运势如何？',
  '我的事业财运如何？适合什么方向？',
  '我现在的大限运势如何？',
  '我的健康需要注意什么？',
  '今年的流年运势如何？',
];

export default function ChatPanel({ chart }: ChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const followRef = useRef(true);
  const touchYRef = useRef<number | null>(null);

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

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;
    const userMsg: Message = { role: 'user', content: text };
    followRef.current = true;
    setAtBottom(true);
    setMessages(prev => [...prev, userMsg, { role: 'assistant', content: '' }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chart, messages: [...messages, userMsg] }),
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
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') break;
            try {
              const parsed = JSON.parse(data);
              const delta = parsed.delta?.text ?? '';
              assistantText += delta;
              setMessages(prev => {
                const updated = [...prev];
                updated[updated.length - 1] = { role: 'assistant', content: assistantText };
                return updated;
              });
            } catch { /* skip */ }
          }
        }
        if (done) break;
      }
    } catch (e) {
      const offline = typeof navigator !== 'undefined' && !navigator.onLine;
      const networkDown = e instanceof TypeError;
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
    }
  };

  return (
    <div className="flex flex-col h-full rounded-xl overflow-hidden card-glass">
      {/* 标题 */}
      <div className="px-4 py-3 flex-shrink-0" style={{ borderBottom: '1px solid var(--t-border)' }}>
        <h3 className="text-xs font-medium tracking-widest" style={{ color: 'var(--t-gold)' }}>AI 命盘解读</h3>
        <p className="text-[10px] mt-0.5" style={{ color: 'var(--t-faint)' }}>倪海厦正宗紫微斗数 · 智慧解析</p>
      </div>

      {/* 消息列表 */}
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
          className="h-full overflow-y-auto min-h-0 p-4 space-y-3"
        >
          {messages.length === 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-8">
              <div className="text-4xl mb-3" style={{ color: 'var(--t-gold)', opacity: 0.15 }}>✦</div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--t-faint)' }}>
                命盘已生成，可直接提问<br />
                或从下方选择常见问题开始解读
              </p>
            </motion.div>
          )}

          <AnimatePresence>
            {messages.map((msg, i) => {
              const isPending = loading && i === messages.length - 1 && msg.role === 'assistant';
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className="max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed"
                    style={msg.role === 'user' ? {
                      background: 'rgba(212,168,67,0.1)',
                      border: '1px solid rgba(212,168,67,0.2)',
                      color: 'var(--t-gold)',
                    } : {
                      background: 'var(--t-card)',
                      border: '1px solid var(--t-border)',
                      color: 'var(--t-text)',
                    }}
                  >
                    {msg.role === 'assistant' && (
                      <div className="text-[10px] mb-1 flex items-center gap-1.5" style={{ color: 'var(--t-faint)' }}>
                        命理师
                        {isPending && msg.content && (
                          <span className="flex items-center gap-1" style={{ color: 'var(--t-gold)' }}>
                            <span className="inline-block w-2 h-2 rounded-full border border-current border-t-transparent animate-spin" />
                            生成中
                          </span>
                        )}
                      </div>
                    )}
                    {isPending && !msg.content ? (
                      <div className="flex items-center gap-2 py-1" role="status" aria-live="polite">
                        <span
                          className="inline-block w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin flex-shrink-0"
                          style={{ color: 'var(--t-gold)' }}
                        />
                        <span className="text-xs" style={{ color: 'var(--t-text2)' }}>AI 模型正在思考…</span>
                      </div>
                    ) : (
                      <div className="whitespace-pre-wrap text-xs leading-relaxed">
                        {msg.content}
                        {isPending && (
                          <span className="inline-block w-1.5 h-3 ml-0.5 animate-pulse" style={{ background: 'var(--t-gold)', opacity: 0.6 }} />
                        )}
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {!atBottom && (
          <button
            type="button"
            onClick={scrollToBottom}
            className="absolute left-1/2 bottom-3 z-10 -translate-x-1/2 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-medium shadow-lg"
            style={{
              background: 'var(--t-card)',
              border: '1px solid rgba(212,168,67,0.4)',
              color: 'var(--t-gold)',
            }}
          >
            {loading && (
              <span className="inline-block w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: 'var(--t-gold)' }} />
            )}
            {loading ? 'AI 生成中 · 回到底部' : '回到底部'}
            <span aria-hidden>↓</span>
          </button>
        )}
      </div>

      {/* 预设问题 */}
      {messages.length === 0 && (
        <div className="px-3 pb-2 flex-shrink-0">
          <div className="grid grid-cols-2 gap-1.5">
            {PRESET_QUESTIONS.map((q, i) => (
              <button
                key={i}
                onClick={() => sendMessage(q)}
                disabled={loading}
                className="text-left text-[10px] rounded-lg px-2.5 py-2 transition-all line-clamp-2"
                style={{
                  color: 'var(--t-text2)',
                  border: '1px solid var(--t-border)',
                  background: 'transparent',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = 'rgba(212,168,67,0.3)';
                  e.currentTarget.style.color = 'var(--t-gold)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = 'var(--t-border)';
                  e.currentTarget.style.color = 'var(--t-text2)';
                }}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 输入框 */}
      <div className="px-3 pb-3 pt-2 flex-shrink-0" style={{ borderTop: '1px solid var(--t-border)' }}>
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage(input)}
            placeholder="输入问题，如：我的感情运势如何？"
            disabled={loading}
            className="flex-1 rounded-lg px-3 py-2 text-xs focus:outline-none transition-colors"
            style={{
              background: 'var(--t-card)',
              border: '1px solid var(--t-border)',
              color: 'var(--t-text)',
            }}
          />
          <button
            onClick={() => sendMessage(input)}
            disabled={loading || !input.trim()}
            className="px-3 py-2 rounded-lg text-xs font-medium transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            style={{
              background: 'rgba(212,168,67,0.15)',
              border: '1px solid rgba(212,168,67,0.25)',
              color: 'var(--t-gold)',
            }}
          >
            解读
          </button>
        </div>
      </div>
    </div>
  );
}
