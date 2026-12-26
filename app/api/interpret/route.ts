import { resolveAiConfig } from '@/lib/ai/config';
import { serializeChartFacts } from '@/lib/ai/chart-facts';
import { INTERPRET_SYSTEM_PROMPT } from '@/lib/ai/prompt';
import { checkRateLimit, jsonError, readJsonBody, streamChat } from '@/lib/ai/http';
import { MAX_INTERPRET_BODY_BYTES, validateChart, validateMessages } from '@/lib/ai/validate';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request): Promise<Response> {
  const config = resolveAiConfig();
  if (!config.configured) {
    console.error(`[interpret] AI not configured: ${config.problem}`);
    return jsonError(503, 'AI 解读服务未配置，请在服务端设置 AI 环境变量');
  }
  const limited = checkRateLimit(req, 'interpret');
  if (limited) return limited;

  const body = await readJsonBody(req, MAX_INTERPRET_BODY_BYTES);
  if (!body.ok) return body.res;
  const input = body.value as { chart?: unknown; messages?: unknown } | null;
  if (!input || typeof input !== 'object') return jsonError(400, '请求格式无效');

  const chart = validateChart(input.chart, '命盘');
  if (!chart.ok) return jsonError(400, chart.error);
  const turns = validateMessages(input.messages);
  if (!turns.ok) return jsonError(400, turns.error);

  return streamChat(
    req,
    config,
    [
      { role: 'system', content: INTERPRET_SYSTEM_PROMPT },
      { role: 'user', content: `以下是命盘事实：\n\n${serializeChartFacts(chart.value)}` },
      ...turns.value,
    ],
    'interpret',
  );
}
