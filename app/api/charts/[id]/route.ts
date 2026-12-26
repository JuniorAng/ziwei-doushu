import { jsonError } from '@/lib/ai/http';
import { getSessionUser, sameOrigin } from '@/lib/server/auth';
import { deleteChart, findChart, isUuid } from '@/lib/server/charts';
import { db, storageUnavailable } from '@/lib/server/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Ctx): Promise<Response> {
  const pool = await db().catch((err: unknown) => {
    console.error(`[charts] schema setup failed: ${err instanceof Error ? err.name : 'unknown'}`);
    return null;
  });
  if (!pool) return storageUnavailable();
  const user = await getSessionUser(pool, req);
  if (!user) return jsonError(401, '请先登录');
  const { id } = await ctx.params;
  if (!isUuid(id)) return jsonError(404, '未找到该命盘');
  const chart = await findChart(pool, user.id, id);
  if (!chart) return jsonError(404, '未找到该命盘');
  return Response.json({ chart }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function DELETE(req: Request, ctx: Ctx): Promise<Response> {
  if (!sameOrigin(req)) return jsonError(403, '请求来源无效');
  const pool = await db().catch((err: unknown) => {
    console.error(`[charts] schema setup failed: ${err instanceof Error ? err.name : 'unknown'}`);
    return null;
  });
  if (!pool) return storageUnavailable();
  const user = await getSessionUser(pool, req);
  if (!user) return jsonError(401, '请先登录');
  const { id } = await ctx.params;
  if (!isUuid(id)) return jsonError(404, '未找到该命盘');
  if (!(await deleteChart(pool, user.id, id))) return jsonError(404, '未找到该命盘');
  return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
}
