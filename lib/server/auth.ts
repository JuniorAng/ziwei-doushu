// Server-only. Password hashing, opaque session cookies and request origin checks.
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import type { Pool } from 'pg';

export const SESSION_COOKIE = 'ziwei_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const KEY_LENGTH = 64;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface SessionUser {
  id: string;
  email: string;
}

function scrypt(password: string, salt: Buffer): Promise<Buffer> {
  const { promise, resolve, reject } = Promise.withResolvers<Buffer>();
  scryptCb(password, salt, KEY_LENGTH, (err, key) => (err ? reject(err) : resolve(key)));
  return promise;
}

/** Stored as `salt:hash`, both hex. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [saltHex, hashHex] = stored.split(':');
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  if (expected.length !== KEY_LENGTH) return false;
  const actual = await scrypt(password, Buffer.from(saltHex, 'hex'));
  return timingSafeEqual(actual, expected);
}

let dummyHash: Promise<string> | undefined;
/** Runs a real scrypt for unknown emails so login timing does not reveal which accounts exist. */
export function dummyPasswordHash(): Promise<string> {
  dummyHash ??= hashPassword(randomBytes(16).toString('hex'));
  return dummyHash;
}

export type Credentials = { ok: true; email: string; password: string } | { ok: false; error: string };

export function parseCredentials(input: unknown): Credentials {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { ok: false, error: '请求格式无效' };
  const email = 'email' in input ? input.email : undefined;
  const password = 'password' in input ? input.password : undefined;
  if (typeof email !== 'string' || typeof password !== 'string') return { ok: false, error: '请输入邮箱和密码' };
  const normalized = email.trim().toLowerCase();
  if (normalized.length > 254 || !EMAIL_RE.test(normalized)) return { ok: false, error: '邮箱格式不正确' };
  if (password.length < 8 || password.length > 128) return { ok: false, error: '密码长度需为 8–128 位' };
  return { ok: true, email: normalized, password };
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

/** Creates a session row and returns the raw token for the cookie. Only the hash is stored. */
export async function createSession(pool: Pool, userId: string): Promise<string> {
  await pool.query('delete from sessions where expires_at < now()');
  const token = randomBytes(32).toString('base64url');
  await pool.query('insert into sessions (token_hash, user_id, expires_at) values ($1, $2, $3)', [
    hashToken(token),
    userId,
    new Date(Date.now() + SESSION_TTL_MS),
  ]);
  return token;
}

export async function deleteSession(pool: Pool, token: string): Promise<void> {
  await pool.query('delete from sessions where token_hash = $1', [hashToken(token)]);
}

export function readCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return null;
}

export function sessionToken(req: Request): string | null {
  return readCookie(req.headers.get('cookie'), SESSION_COOKIE);
}

/** Returns the user for a valid, unexpired session cookie, or null. */
export async function getSessionUser(pool: Pool, req: Request): Promise<SessionUser | null> {
  const token = sessionToken(req);
  if (!token) return null;
  const { rows } = await pool.query<{ id: string; email: string }>(
    `select u.id, u.email from sessions s join users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now()`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
}

/** Set-Cookie value. Pass null to clear the cookie. Secure only when the request is HTTPS. */
export function sessionCookie(req: Request, token: string | null): string {
  const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0].trim();
  const secure = forwardedProto === 'https' || new URL(req.url).protocol === 'https:';
  const attrs = [`Path=/`, 'HttpOnly', 'SameSite=Lax', `Max-Age=${token ? SESSION_TTL_MS / 1000 : 0}`];
  if (secure) attrs.push('Secure');
  return `${SESSION_COOKIE}=${token ?? ''}; ${attrs.join('; ')}`;
}

/** Rejects cross-site mutations when an Origin header is present. Missing Origin (curl, tests) is allowed. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (origin === null) return true;
  const host = req.headers.get('x-forwarded-host')?.split(',')[0].trim() || req.headers.get('host');
  try {
    return new URL(origin).host.toLowerCase() === host?.toLowerCase();
  } catch {
    return false;
  }
}
