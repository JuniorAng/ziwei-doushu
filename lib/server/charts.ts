// Server-only. Saved chart queries, scoped to one user per call.
import type { Pool } from 'pg';
import type { BirthFormState } from '@/components/BirthForm';
import { chartDedupeKey, chartLabel, type StoredChart } from '@/lib/ziwei/chart-record';

export const CHART_BODY_MAX_BYTES = 32 * 1024;
const LIST_LIMIT = 500;
const FUTURE_SLACK_MS = 24 * 60 * 60 * 1000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Selects the epoch ms as float8 and the form as jsonb; pg returns jsonb already parsed.
const COLUMNS = `id, label, form, (extract(epoch from saved_at) * 1000)::float8 as saved_ms`;

interface ChartRow {
  id: string;
  label: string;
  form: BirthFormState;
  saved_ms: number;
}

const toStored = (row: ChartRow): StoredChart => ({
  id: row.id,
  label: row.label,
  form: row.form,
  savedAt: Math.round(row.saved_ms),
});

export const isUuid = (value: string) => UUID_RE.test(value);

/** Clamps a client-supplied savedAt to [0, now + 1 day]; falls back to now when absent or invalid. */
export function resolveSavedAt(input: unknown, now = Date.now()): number {
  if (typeof input !== 'number' || !Number.isFinite(input)) return now;
  return Math.min(Math.max(Math.floor(input), 0), now + FUTURE_SLACK_MS);
}

export async function listCharts(pool: Pool, userId: string): Promise<StoredChart[]> {
  const { rows } = await pool.query<ChartRow>(
    `select ${COLUMNS} from charts where user_id = $1 order by saved_at desc limit $2`,
    [userId, LIST_LIMIT],
  );
  return rows.map(toStored);
}

export async function findChart(pool: Pool, userId: string, id: string): Promise<StoredChart | null> {
  const { rows } = await pool.query<ChartRow>(
    `select ${COLUMNS} from charts where id = $1 and user_id = $2`,
    [id, userId],
  );
  return rows[0] ? toStored(rows[0]) : null;
}

/** Inserts or, for the same birth data and gender, replaces the existing chart. */
export async function upsertChart(
  pool: Pool,
  userId: string,
  form: BirthFormState,
  savedAt: number,
): Promise<StoredChart> {
  const { rows } = await pool.query<ChartRow>(
    `insert into charts (id, user_id, label, form, dedupe_key, saved_at)
     values ($1, $2, $3, $4::jsonb, $5, to_timestamp($6::float8 / 1000))
     on conflict (user_id, dedupe_key) do update
       set label = excluded.label, form = excluded.form, saved_at = excluded.saved_at
     returning ${COLUMNS}`,
    [crypto.randomUUID(), userId, chartLabel(form), JSON.stringify(form), chartDedupeKey(form), savedAt],
  );
  return toStored(rows[0]);
}

export async function deleteChart(pool: Pool, userId: string, id: string): Promise<boolean> {
  const result = await pool.query('delete from charts where id = $1 and user_id = $2', [id, userId]);
  return (result.rowCount ?? 0) > 0;
}
