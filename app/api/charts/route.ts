import { jsonError, readJsonBody } from '@/lib/ai/http';
import { getSessionUser, sameOrigin } from '@/lib/server/auth';
import { CHART_BODY_MAX_BYTES, listCharts, resolveSavedAt, upsertChart } from '@/lib/server/charts';
import { db, storageUnavailable } from '@/lib/server/db';
import { normalizeBirthForm } from '@/lib/ziwei/chart-record';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request): Promise<Response> {
  const pool = await db().catch((err: unknown) => {
    console.error(`[charts] schema setup failed: ${err instanceof Error ? err.name : 'unknown'}`);
    return null;
  });
  if (!pool) return storageUnavailable();
  const user = await getSessionUser(pool, req);
  if (!user) return jsonError(401, '请先登录');
  return Response.json({ charts: await listCharts(pool, user.id) }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return jsonError(403, '请求来源无效');
  const pool = await db().catch((err: unknown) => {
    console.error(`[charts] schema setup failed: ${err instanceof Error ? err.name : 'unknown'}`);
    return null;
  });
  if (!pool) return storageUnavailable();
  const user = await getSessionUser(pool, req);
  if (!user) return jsonError(401, '请先登录');

  const body = await readJsonBody(req, CHART_BODY_MAX_BYTES);
  if (!body.ok) return body.res;
  if (!body.value || typeof body.value !== 'object' || Array.isArray(body.value)) return jsonError(400, '请求格式无效');
  const form = normalizeBirthForm('form' in body.value ? body.value.form : undefined);
  if (!form) return jsonError(400, '命盘信息无效');
  const savedAt = resolveSavedAt('savedAt' in body.value ? body.value.savedAt : undefined);

  const chart = await upsertChart(pool, user.id, form, savedAt);
  return Response.json({ chart }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
}
