import { checkRateLimit, jsonError, readJsonBody } from '@/lib/ai/http';
import { createSession, hashPassword, parseCredentials, sameOrigin, sessionCookie } from '@/lib/server/auth';
import { db, isUniqueViolation, storageUnavailable } from '@/lib/server/db';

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

  const passwordHash = await hashPassword(creds.password);
  const id = crypto.randomUUID();
  try {
    await pool.query('insert into users (id, email, password_hash) values ($1, $2, $3)', [id, creds.email, passwordHash]);
  } catch (err) {
    if (isUniqueViolation(err)) return jsonError(409, '该邮箱已注册');
    throw err;
  }

  const token = await createSession(pool, id);
  return Response.json(
    { user: { id, email: creds.email } },
    { status: 201, headers: { 'Cache-Control': 'no-store', 'Set-Cookie': sessionCookie(req, token) } },
  );
}
