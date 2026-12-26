// Server-only: import from API routes, never from client components.

export const AI_PROVIDER_PRESETS: Record<string, { baseUrl: string; model: string }> = {
  opendesign: {
    baseUrl: 'https://amr-link.open-design.ai/v1',
    model: 'deepseek-v4.1-flash-eco-1214',
  },
};

export const REASONING_EFFORTS = ['low', 'medium', 'high', 'max'] as const;
export type ReasoningEffort = (typeof REASONING_EFFORTS)[number];

export interface AiConfig {
  /** True only when key, base URL, model and numeric options are all valid. */
  configured: boolean;
  provider: string;
  baseUrl: string;
  model: string;
  apiKey: string;
  reasoningEffort?: ReasoningEffort;
  maxTokens: number;
  timeoutMs: number;
  /** Server-side description of what is misconfigured. Never contains the key. */
  problem?: string;
}

export const AI_MAX_TOKENS_DEFAULT = 8192;
export const AI_MAX_TOKENS_RANGE = [256, 32768] as const;
export const AI_TIMEOUT_MS_DEFAULT = 180000;
export const AI_TIMEOUT_MS_RANGE = [5000, 600000] as const;

export type ParsedInt = { value: number } | { error: string };

/** Parses an optional integer env value. Empty input yields the fallback. */
export function parseBoundedInt(
  name: string,
  raw: string | undefined,
  fallback: number,
  [min, max]: readonly [number, number],
): ParsedInt {
  const text = raw?.trim() ?? '';
  if (text === '') return { value: fallback };
  if (!/^\d+$/.test(text)) return { error: `${name} 必须是整数` };
  const value = Number(text);
  if (value < min || value > max) return { error: `${name} 需在 ${min}-${max} 之间` };
  return { value };
}

export function resolveAiConfig(env: Record<string, string | undefined> = process.env): AiConfig {
  const provider = (env.AI_PROVIDER ?? '').trim().toLowerCase() || 'custom';
  const preset = AI_PROVIDER_PRESETS[provider];
  const baseUrl = ((env.AI_BASE_URL ?? '').trim() || preset?.baseUrl || '').replace(/\/+$/, '');
  const model = (env.AI_MODEL ?? '').trim() || preset?.model || '';
  const apiKey = (env.AI_API_KEY ?? '').trim() || (env.OPENDESIGN_API_KEY ?? '').trim();

  const problems: string[] = [];
  if (!apiKey) problems.push('未设置 AI_API_KEY');
  if (!baseUrl) problems.push('未设置 AI_BASE_URL');
  else if (!/^https?:\/\//i.test(baseUrl)) problems.push('AI_BASE_URL 必须以 http(s):// 开头');
  if (!model) problems.push('未设置 AI_MODEL');

  const maxTokens = parseBoundedInt('AI_MAX_TOKENS', env.AI_MAX_TOKENS, AI_MAX_TOKENS_DEFAULT, AI_MAX_TOKENS_RANGE);
  const timeoutMs = parseBoundedInt('AI_TIMEOUT_MS', env.AI_TIMEOUT_MS, AI_TIMEOUT_MS_DEFAULT, AI_TIMEOUT_MS_RANGE);
  if ('error' in maxTokens) problems.push(maxTokens.error);
  if ('error' in timeoutMs) problems.push(timeoutMs.error);

  const effortRaw = (env.AI_REASONING_EFFORT ?? '').trim().toLowerCase();
  let reasoningEffort: ReasoningEffort | undefined;
  if (effortRaw) {
    if ((REASONING_EFFORTS as readonly string[]).includes(effortRaw)) reasoningEffort = effortRaw as ReasoningEffort;
    else problems.push(`AI_REASONING_EFFORT 仅支持 ${REASONING_EFFORTS.join('/')}`);
  }

  return {
    configured: problems.length === 0,
    provider,
    baseUrl,
    model,
    apiKey,
    reasoningEffort,
    maxTokens: 'value' in maxTokens ? maxTokens.value : AI_MAX_TOKENS_DEFAULT,
    timeoutMs: 'value' in timeoutMs ? timeoutMs.value : AI_TIMEOUT_MS_DEFAULT,
    problem: problems.length ? problems.join('；') : undefined,
  };
}
