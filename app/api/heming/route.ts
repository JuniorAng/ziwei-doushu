import { resolveAiConfig } from '@/lib/ai/config';
import { serializeChartFacts } from '@/lib/ai/chart-facts';
import {
  HEMING_OVERVIEW_REQUEST,
  HEMING_OVERVIEW_SECTIONS,
  HEMING_QUESTION_RULES,
  HEMING_SYSTEM_PROMPT,
} from '@/lib/ai/prompt';
import { checkRateLimit, jsonError, readJsonBody, streamChat } from '@/lib/ai/http';
import { MAX_HEMING_BODY_BYTES, validateChart, validateQuestion } from '@/lib/ai/validate';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request): Promise<Response> {
  const config = resolveAiConfig();
  if (!config.configured) {
    console.error(`[heming] AI not configured: ${config.problem}`);
    return jsonError(503, 'AI 合盘服务未配置，请在服务端设置 AI 环境变量');
  }
  const limited = checkRateLimit(req, 'heming');
  if (limited) return limited;

  const body = await readJsonBody(req, MAX_HEMING_BODY_BYTES);
  if (!body.ok) return body.res;
  const input = body.value as { chartA?: unknown; chartB?: unknown; question?: unknown } | null;
  if (!input || typeof input !== 'object') return jsonError(400, '请求格式无效');

  const a = validateChart(input.chartA, '甲方命盘');
  if (!a.ok) return jsonError(400, a.error);
  const b = validateChart(input.chartB, '乙方命盘');
  if (!b.ok) return jsonError(400, b.error);
  const q = validateQuestion(input.question);
  if (!q.ok) return jsonError(400, q.error);

  const task = q.value ? `${HEMING_QUESTION_RULES}\n\n用户问题：${q.value}` : `${HEMING_OVERVIEW_REQUEST}\n\n${HEMING_OVERVIEW_SECTIONS}`;
  const facts = `${serializeChartFacts(a.value, '甲方')}\n\n${serializeChartFacts(b.value, '乙方')}`;

  return streamChat(
    req,
    config,
    [
      { role: 'system', content: HEMING_SYSTEM_PROMPT },
      { role: 'user', content: `以下是两份命盘事实：\n\n${facts}\n\n${task}` },
    ],
    'heming',
  );
}
