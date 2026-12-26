// Server-only. Postgres pool and idempotent schema setup for accounts and saved charts.
import { Pool } from 'pg';
import { jsonError } from '@/lib/ai/http';

const STORAGE_MESSAGE = '账号服务未配置，请设置 DATABASE_URL';

// Survives dev hot reloads so each reload does not open a new pool or re-run the schema.
const g = globalThis as unknown as { __ziweiPool?: Pool; __ziweiSchema?: Promise<void> };

const SCHEMA_SQL = `
create table if not exists users (
  id uuid primary key,
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);
create table if not exists sessions (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists sessions_user_id_idx on sessions (user_id);
create table if not exists charts (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  label text not null,
  form jsonb not null,
  dedupe_key text not null,
  saved_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (user_id, dedupe_key)
);
create index if not exists charts_user_saved_idx on charts (user_id, saved_at desc);
`;

function getPool(): Pool {
  if (!g.__ziweiPool) {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
    pool.on('error', (err) => console.error(`[db] idle client error: ${err.message}`));
    g.__ziweiPool = pool;
  }
  return g.__ziweiPool;
}

async function migrate(pool: Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('begin');
    // Serializes concurrent server instances starting at the same time.
    await client.query('select pg_advisory_xact_lock(724001)');
    await client.query(SCHEMA_SQL);
    await client.query('commit');
  } catch (err) {
    await client.query('rollback').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

/** Returns a ready pool, or null when DATABASE_URL is not set. Creates the schema on first use. */
export async function db(): Promise<Pool | null> {
  if (!process.env.DATABASE_URL) return null;
  const pool = getPool();
  g.__ziweiSchema ??= migrate(pool).catch((err) => {
    g.__ziweiSchema = undefined; // Allow a retry after a transient failure.
    throw err;
  });
  await g.__ziweiSchema;
  return pool;
}

export function storageUnavailable(): Response {
  return jsonError(503, STORAGE_MESSAGE);
}

export function isUniqueViolation(err: unknown): boolean {
  return typeof err === 'object' && err !== null && 'code' in err && err.code === '23505';
}
