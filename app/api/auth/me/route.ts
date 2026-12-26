import { getSessionUser, sessionCookie, sessionToken } from '@/lib/server/auth';
import { db } from '@/lib/server/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function GET(req: Request): Promise<Response> {
  if (!process.env.DATABASE_URL) {
    return Response.json({ user: null, storageConfigured: false }, { headers: NO_STORE });
  }
  if (!sessionToken(req)) {
    return Response.json({ user: null, storageConfigured: true }, { headers: NO_STORE });
  }
  const pool = await db().catch((err: unknown) => {
    console.error(`[auth] schema setup failed: ${err instanceof Error ? err.name : 'unknown'}`);
    return null;
  });
  if (!pool) return Response.json({ user: null, storageConfigured: false }, { headers: NO_STORE });

  const user = await getSessionUser(pool, req);
  const headers = user ? NO_STORE : { ...NO_STORE, 'Set-Cookie': sessionCookie(req, null) };
  return Response.json({ user, storageConfigured: true }, { headers });
}
