// Server-only. Request body reading, JSON errors, per-IP rate limit and SSE response building.
import { openChatStream, AiUpstreamError, type ChatMessage } from './upstream';
import { iterateContentDeltas } from './sse';
import type { AiConfig } from './config';

export function jsonError(status: number, error: string): Response {
  return Response.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function readJsonBody(req: Request, maxBytes: number): Promise<{ ok: true; value: unknown } | { ok: false; res: Response }> {
  const declared = Number(req.headers.get('content-length') ?? '');
  if (Number.isFinite(declared) && declared > maxBytes) {
    return { ok: false, res: jsonError(413, '请求内容过大') };
  }
  let text: string;
  try {
    const buf = await req.arrayBuffer();
    if (buf.byteLength > maxBytes) return { ok: false, res: jsonError(413, '请求内容过大') };
    text = new TextDecoder().decode(buf);
  } catch {
    return { ok: false, res: jsonError(400, '请求读取失败') };
  }
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, res: jsonError(400, '请求格式不是有效的 JSON') };
  }
}

const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 20;
const hits = new Map<string, number[]>();
let lastSweep = 0;

/**
 * Fixed-memory, per-process sliding-window limiter. Each server instance has its own counts;
 * production behind several instances needs a shared store (e.g. Redis).
 */
export function checkRateLimit(req: Request, bucket: string): Response | null {
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = forwarded || req.headers.get('x-real-ip')?.trim() || 'unknown';
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  if (now - lastSweep > RATE_WINDOW_MS) {
    lastSweep = now;
    for (const [k, times] of hits) {
      if (!times.length || now - times[times.length - 1] > RATE_WINDOW_MS) hits.delete(k);
    }
  }
  const recent = (hits.get(key) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    hits.set(key, recent);
    return jsonError(429, '请求过于频繁，请稍后再试');
  }
  recent.push(now);
  hits.set(key, recent);
  return null;
}

const encoder = new TextEncoder();
const frame = (obj: unknown) => encoder.encode(`data: ${JSON.stringify(obj)}\n\n`);
const DONE = encoder.encode('data: [DONE]\n\n');

/**
 * Opens upstream before responding, so upstream failures return a JSON error status.
 * Returns an SSE response; mid-stream failures append a notice and close cleanly.
 */
export async function streamChat(
  req: Request,
  config: AiConfig,
  messages: ChatMessage[],
  logTag: string,
): Promise<Response> {
  let upstream: Awaited<ReturnType<typeof openChatStream>>;
  try {
    upstream = await openChatStream(config, messages, req.signal);
  } catch (err) {
    if (err instanceof AiUpstreamError) {
      if (err.status !== 499) console.error(`[${logTag}] upstream failed: ${err.status}`);
      return err.status === 499 ? new Response(null, { status: 499 }) : jsonError(err.status, err.userMessage);
    }
    console.error(`[${logTag}] upstream failed unexpectedly`);
    return jsonError(502, 'AI 服务暂时不可用，请稍后重试');
  }

  const deltas = iterateContentDeltas(upstream.body);
  let closed = false;
  const finish = async () => {
    closed = true;
    upstream.dispose();
  };

  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (closed) return;
      try {
        const next = await deltas.next();
        if (closed) return;
        if (next.done) {
          controller.enqueue(DONE);
          controller.close();
          await finish();
          return;
        }
        controller.enqueue(frame({ delta: { text: next.value } }));
      } catch (err) {
        if (closed) return;
        console.error(`[${logTag}] stream interrupted: ${err instanceof Error ? err.name : 'unknown'}`);
        try {
          controller.enqueue(frame({ delta: { text: '\n\n（AI 输出中断，请重新提问）' } }));
          controller.enqueue(DONE);
          controller.close();
        } catch {
          // Client already gone.
        }
        await finish();
      }
    },
    async cancel() {
      closed = true;
      upstream.dispose();
      await deltas.return(undefined).catch(() => {});
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
      Connection: 'keep-alive',
    },
  });
}
