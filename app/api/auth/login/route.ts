import { checkRateLimit, jsonError, readJsonBody } from '@/lib/ai/http';
import {
  createSession,
  dummyPasswordHash,
  parseCredentials,
  sameOrigin,
  sessionCookie,
  verifyPassword,
} from '@/lib/server/auth';
import { db, storageUnavailable } from '@/lib/server/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BODY_MAX_BYTES = 4 * 1024;

export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return jsonError(403, '请求来源无效');
  const pool = await db().catch((err: unknown) => {
    console.error(`[auth] schema setup failed: ${err instanceof Error ? err.name : 'unknown'}`);
    return null;
  });
  if (!pool) return storageUnavailable();
  const limited = checkRateLimit(req, 'auth');
  if (limited) return limited;

  const body = await readJsonBody(req, BODY_MAX_BYTES);
  if (!body.ok) return body.res;
  const creds = parseCredentials(body.value);
  if (!creds.ok) return jsonError(400, creds.error);

  const { rows } = await pool.query<{ id: string; email: string; password_hash: string }>(
    'select id, email, password_hash from users where email = $1',
    [creds.email],
  );
  const row = rows[0];
  // Always run one scrypt so response timing does not reveal whether the email exists.
  const valid = await verifyPassword(creds.password, row?.password_hash ?? (await dummyPasswordHash()));
  if (!row || !valid) return jsonError(401, '邮箱或密码错误');

  const token = await createSession(pool, row.id);
  return Response.json(
    { user: { id: row.id, email: row.email } },
    { status: 200, headers: { 'Cache-Control': 'no-store', 'Set-Cookie': sessionCookie(req, token) } },
  );
}
