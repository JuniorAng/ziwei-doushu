import { jsonError } from '@/lib/ai/http';
import { deleteSession, sameOrigin, sessionCookie, sessionToken } from '@/lib/server/auth';
import { db, storageUnavailable } from '@/lib/server/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return jsonError(403, '请求来源无效');
  const pool = await db().catch((err: unknown) => {
    console.error(`[auth] schema setup failed: ${err instanceof Error ? err.name : 'unknown'}`);
    return null;
  });
  if (!pool) return storageUnavailable();

  const token = sessionToken(req);
  if (token) await deleteSession(pool, token);
  return Response.json(
    { ok: true },
    { status: 200, headers: { 'Cache-Control': 'no-store', 'Set-Cookie': sessionCookie(req, null) } },
  );
}
