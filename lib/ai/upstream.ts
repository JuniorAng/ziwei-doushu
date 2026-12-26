// Server-only. Opens the upstream chat-completions stream and classifies failures.
import type { AiConfig } from './config';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export class AiUpstreamError extends Error {
  constructor(
    readonly status: number,
    readonly userMessage: string,
  ) {
    super(userMessage);
  }
}

/** Maps an upstream HTTP status to a status and Chinese message safe to show the client. */
export function classifyUpstreamStatus(upstreamStatus: number): AiUpstreamError {
  if (upstreamStatus === 401 || upstreamStatus === 403) {
    return new AiUpstreamError(502, 'AI 服务鉴权失败，请检查 AI_API_KEY 配置');
  }
  if (upstreamStatus === 429) {
    return new AiUpstreamError(429, 'AI 服务请求过于频繁，请稍后再试');
  }
  if (upstreamStatus === 400 || upstreamStatus === 404 || upstreamStatus === 422) {
    return new AiUpstreamError(502, 'AI 服务拒绝了请求，请检查 AI_MODEL 与 AI_BASE_URL 配置');
  }
  return new AiUpstreamError(502, 'AI 服务暂时不可用，请稍后重试');
}

/**
 * Starts a streaming chat completion. Resolves once upstream answers 2xx, so the caller can
 * still return a JSON error status. `signal` is the client abort; the overall timeout is
 * `config.timeoutMs`. Call `dispose` when the stream is finished or abandoned.
 */
export async function openChatStream(
  config: AiConfig,
  messages: ChatMessage[],
  signal: AbortSignal,
): Promise<{ body: ReadableStream<Uint8Array>; dispose: () => void }> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal.aborted) controller.abort();
  else signal.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(abort, config.timeoutMs);
  const dispose = () => {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
  };

  const payload: Record<string, unknown> = {
    model: config.model,
    messages,
    stream: true,
    max_tokens: config.maxTokens,
  };
  if (config.reasoningEffort) payload.reasoning_effort = config.reasoningEffort;

  let res: Response;
  try {
    res = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch {
    dispose();
    if (signal.aborted) throw new AiUpstreamError(499, '客户端已断开');
    throw new AiUpstreamError(504, 'AI 服务连接超时或不可达，请稍后重试');
  }

  if (!res.ok || !res.body) {
    // Drain the error body so the socket is freed; its content is never forwarded.
    await res.body?.cancel().catch(() => {});
    dispose();
    throw classifyUpstreamStatus(res.status);
  }
  return { body: res.body, dispose };
}
