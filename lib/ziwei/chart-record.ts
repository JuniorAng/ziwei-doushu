import type { BirthFormState } from '@/components/BirthForm';
import { BIRTH_YEAR_MAX, BIRTH_YEAR_MIN } from './birth-year';

/** Same shape as the local HistoryEntry, shared by browser and server storage. */
export interface StoredChart {
  id: string;
  label: string;
  form: BirthFormState;
  savedAt: number;
}

/** Same birth data + gender = same saved chart; matches the original localStorage merge rule. */
export function chartDedupeKey(form: Pick<BirthFormState, 'year' | 'month' | 'day' | 'gender' | 'clockHour' | 'clockMinute'>): string {
  return [form.year, form.month, form.day, form.gender, form.clockHour, form.clockMinute].join('|');
}

export function chartLabel(form: Pick<BirthFormState, 'name' | 'year' | 'month' | 'day' | 'city' | 'province' | 'gender'>): string {
  return [
    form.name,
    `${form.year}年${form.month}月${form.day}日`,
    form.city || form.province || '',
    form.gender === 'male' ? '男' : '女',
  ].filter(Boolean).join(' · ');
}

function text(value: unknown, max: number): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value !== 'string') return null;
  const clean = value.trim();
  return clean.length <= max ? clean : null;
}

/** Validate an untrusted API form and return the normalized BirthFormState, or null. */
export function normalizeBirthForm(input: unknown): BirthFormState | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const raw = input as Record<string, unknown>;

  const name = text(raw.name ?? '', 80);
  const year = text(raw.year, 4);
  const month = text(raw.month, 2);
  const day = text(raw.day, 2);
  const clockHour = text(raw.clockHour ?? '', 2);
  const clockMinute = text(raw.clockMinute ?? '', 2);
  const province = text(raw.province ?? '', 80);
  const city = text(raw.city ?? '', 80);
  if (
    name === null || year === null || month === null || day === null
    || clockHour === null || clockMinute === null || province === null || city === null
  ) return null;

  const y = Number(year); const m = Number(month); const d = Number(day);
  if (!/^\d{4}$/.test(year) || y < BIRTH_YEAR_MIN || y > BIRTH_YEAR_MAX) return null;
  if (!/^\d{1,2}$/.test(month) || m < 1 || m > 12) return null;
  if (!/^\d{1,2}$/.test(day) || d < 1 || d > 31) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;

  if (clockHour !== '' && (!/^\d{1,2}$/.test(clockHour) || Number(clockHour) > 23)) return null;
  if (clockMinute !== '' && (!/^\d{1,2}$/.test(clockMinute) || Number(clockMinute) > 59)) return null;
  if (typeof raw.unknownTime !== 'undefined' && typeof raw.unknownTime !== 'boolean') return null;
  if (raw.gender !== 'male' && raw.gender !== 'female') return null;

  const longitude = Number(raw.longitude);
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) return null;

  return {
    name,
    year,
    month,
    day,
    clockHour,
    clockMinute,
    unknownTime: raw.unknownTime === true,
    province,
    city,
    longitude,
    gender: raw.gender,
  };
}
