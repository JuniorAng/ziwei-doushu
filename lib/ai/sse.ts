// Server-only. Incremental SSE parser for OpenAI-compatible chat streams.

export interface SseParser {
  push(text: string): void;
  end(): void;
}

/** Calls `onData` once per dispatched event. Accepts LF or CRLF, any chunk split. */
export function createSseParser(onData: (data: string) => void): SseParser {
  let buffer = '';
  let dataLines: string[] = [];

  const dispatch = () => {
    if (dataLines.length === 0) return;
    const data = dataLines.join('\n');
    dataLines = [];
    onData(data);
  };

  const handleLine = (raw: string) => {
    const line = raw.endsWith('\r') ? raw.slice(0, -1) : raw;
    if (line === '') return dispatch();
    if (line.startsWith(':')) return;
    const colon = line.indexOf(':');
    const field = colon === -1 ? line : line.slice(0, colon);
    if (field !== 'data') return;
    let value = colon === -1 ? '' : line.slice(colon + 1);
    if (value.startsWith(' ')) value = value.slice(1);
    dataLines.push(value);
  };

  return {
    push(text) {
      buffer += text;
      let start = 0;
      let nl: number;
      while ((nl = buffer.indexOf('\n', start)) !== -1) {
        handleLine(buffer.slice(start, nl));
        start = nl + 1;
      }
      buffer = buffer.slice(start);
    },
    end() {
      if (buffer !== '') handleLine(buffer);
      buffer = '';
      dispatch();
    },
  };
}

/** Thrown when the upstream stream reports an in-band error event. */
export class UpstreamStreamError extends Error {}

/** Returns the concatenated `delta.content` of one chat-completion chunk. Reasoning fields are ignored. */
export function extractContentDelta(data: string): string {
  let parsed: unknown;
  try {
    parsed = JSON.parse(data);
  } catch {
    return '';
  }
  if (!parsed || typeof parsed !== 'object') return '';
  const obj = parsed as { error?: unknown; choices?: unknown };
  if (obj.error) throw new UpstreamStreamError('upstream error event');
  if (!Array.isArray(obj.choices)) return '';
  let text = '';
  for (const choice of obj.choices) {
    const content = (choice as { delta?: { content?: unknown } } | null)?.delta?.content;
    if (typeof content === 'string') text += content;
  }
  return text;
}

/** Yields content text from an upstream byte stream until `[DONE]` or EOF. */
export async function* iterateContentDeltas(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let queue: string[] = [];
  let finished = false;
  const parser = createSseParser((data) => {
    if (finished) return;
    if (data === '[DONE]') {
      finished = true;
      return;
    }
    const text = extractContentDelta(data);
    if (text) queue.push(text);
  });
  try {
    while (!finished) {
      const { done, value } = await reader.read();
      if (done) break;
      parser.push(decoder.decode(value, { stream: true }));
      if (queue.length) {
        const batch = queue;
        queue = [];
        for (const text of batch) yield text;
      }
    }
    if (!finished) parser.push(decoder.decode());
    parser.end();
    const rest = queue;
    queue = [];
    for (const text of rest) yield text;
  } finally {
    reader.cancel().catch(() => {});
  }
}
