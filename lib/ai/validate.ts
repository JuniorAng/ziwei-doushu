// Server-only. Input validation for AI routes. Returns a Chinese error message on failure.
import type { ZiweiChart } from '@/lib/ziwei/types';

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export const MAX_MESSAGES = 30;
export const MAX_MESSAGE_CHARS = 6000;
export const MAX_QUESTION_CHARS = 2000;
export const MAX_INTERPRET_BODY_BYTES = 512 * 1024;
export const MAX_HEMING_BODY_BYTES = 128 * 1024;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isInt = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

/** Rejects anything that is not a plausible chart produced by the app's generator. */
export function validateChart(raw: unknown, label: string): Result<ZiweiChart> {
  const bad = (why: string): Result<ZiweiChart> => ({ ok: false, error: `${label}数据不完整：${why}` });
  if (!isObj(raw)) return bad('应为对象');
  const bi = raw.birthInfo;
  if (!isObj(bi)) return bad('缺少出生信息');
  if (bi.gender !== 'male' && bi.gender !== 'female') return bad('性别无效');
  if (!isInt(bi.year, 1, 9999) || !isInt(bi.month, 1, 12) || !isInt(bi.day, 1, 31) || !isInt(bi.hour, 0, 11)) {
    return bad('出生日期或时辰无效');
  }
  if (raw.lunarInfo !== undefined && !isObj(raw.lunarInfo)) return bad('农历信息无效');
  if (!isInt(raw.mingGongBranch, 0, 11) || !isInt(raw.shenGongBranch, 0, 11)) return bad('命宫或身宫无效');
  if (typeof raw.wuxingJuName !== 'string') return bad('五行局无效');
  if (!Array.isArray(raw.palaces) || raw.palaces.length !== 12) return bad('十二宫数量应为 12');
  for (const p of raw.palaces) {
    if (!isObj(p) || !isInt(p.branch, 0, 11) || !isInt(p.stem, 0, 9) || typeof p.name !== 'string') {
      return bad('宫位数据无效');
    }
    if (!Array.isArray(p.stars) || p.stars.length > 30) return bad('星曜数据无效');
  }
  if (!Array.isArray(raw.daXians) || raw.daXians.length > 24) return bad('大限数据无效');
  if (!isInt(raw.currentAge, 0, 200)) return bad('当前年龄无效');
  if (!isInt(raw.currentDaXianIndex, -1, 24)) return bad('当前大限无效');
  if (!isInt(raw.ziweiPos, 0, 11)) return bad('紫微星位无效');
  return { ok: true, value: raw as unknown as ZiweiChart };
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

/** Keeps only user/assistant turns with bounded text. Client system messages are dropped. */
export function validateMessages(raw: unknown): Result<ChatTurn[]> {
  if (!Array.isArray(raw) || raw.length === 0) return { ok: false, error: '缺少对话内容' };
  if (raw.length > MAX_MESSAGES) return { ok: false, error: `对话过长，最多 ${MAX_MESSAGES} 条消息` };
  const out: ChatTurn[] = [];
  for (const m of raw) {
    if (!isObj(m)) return { ok: false, error: '消息格式无效' };
    if (m.role !== 'user' && m.role !== 'assistant') return { ok: false, error: '消息角色无效' };
    if (typeof m.content !== 'string' || m.content.trim() === '') return { ok: false, error: '消息内容不能为空' };
    if (m.content.length > MAX_MESSAGE_CHARS) return { ok: false, error: `单条消息不能超过 ${MAX_MESSAGE_CHARS} 字` };
    out.push({ role: m.role, content: m.content });
  }
  if (out[out.length - 1].role !== 'user') return { ok: false, error: '最后一条消息必须来自用户' };
  return { ok: true, value: out };
}

export function validateQuestion(raw: unknown): Result<string | undefined> {
  if (raw === undefined || raw === null) return { ok: true, value: undefined };
  if (typeof raw !== 'string') return { ok: false, error: '问题必须是文本' };
  const trimmed = raw.trim();
  if (trimmed.length > MAX_QUESTION_CHARS) return { ok: false, error: `问题不能超过 ${MAX_QUESTION_CHARS} 字` };
  return { ok: true, value: trimmed || undefined };
}
