// Server-only. Serializes the known ZiweiChart fields into compact Chinese text for the model.
// Reads only named fields, so extra client-supplied properties never reach the prompt.
import { BRANCHES, STEMS } from '@/lib/ziwei/constants';
import type { ZiweiChart, Palace, Star, DaXian } from '@/lib/ziwei/types';

const MAX_TEXT = 40;

function text(value: unknown, fallback = '未知'): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.replace(/[\u0000-\u001f\u007f`]/g, ' ').trim().slice(0, MAX_TEXT);
  return cleaned || fallback;
}

function branchName(index: unknown): string {
  return typeof index === 'number' && BRANCHES[index] !== undefined ? BRANCHES[index] : '未知';
}

function stemName(index: unknown): string {
  return typeof index === 'number' && STEMS[index] !== undefined ? STEMS[index] : '未知';
}

function starText(star: Star): string {
  const extra = [star.brightnessRaw, star.siHua ? `化${star.siHua}` : ''].filter(Boolean).join('·');
  return extra ? `${text(star.name)}(${extra})` : text(star.name);
}

function palaceLine(palace: Palace): string {
  const tags = [
    palace.isMingGong ? '命宫' : '',
    palace.isShenGong ? '身宫' : '',
    palace.isCurrentDaXian ? '当前大限' : '',
  ].filter(Boolean);
  const head = `- ${text(palace.name)}（${branchName(palace.branch)}宫，宫干${stemName(palace.stem)}）${tags.length ? ` [${tags.join('、')}]` : ''}`;
  const parts: string[] = [];
  const stars = Array.isArray(palace.stars) ? palace.stars : [];
  if (palace.isEmpty) parts.push('空宫');
  if (stars.length) parts.push(`星曜：${stars.map(starText).join('、')}`);
  if (palace.isEmpty && palace.borrowedFromName) {
    parts.push(`借${text(palace.borrowedFromName)}对宫星：${(palace.borrowedStars ?? []).map((name) => text(name)).join('、') || '无'}`);
  }
  if (Array.isArray(palace.selfSihua) && palace.selfSihua.length) {
    parts.push(`自化：${palace.selfSihua.map((m) => `${m.siHua}化入${text(m.starName)}`).join('、')}`);
  }
  if (Array.isArray(palace.daXianAge)) parts.push(`大限${palace.daXianAge[0]}-${palace.daXianAge[1]}岁`);
  return [head, ...parts.map((p) => `  ${p}`)].join('\n');
}

function daXianLine(d: DaXian, index: number, current: number): string {
  const si = d.siHua
    ? `四化：禄${text(d.siHua.lu)} 权${text(d.siHua.quan)} 科${text(d.siHua.ke)} 忌${text(d.siHua.ji)}`
    : '';
  const marker = index === current ? ' [当前]' : '';
  const stem = d.stemName ? text(d.stemName) : stemName(d.stemIndex);
  return `- ${d.startAge}-${d.endAge}岁 ${text(d.palaceName)}（${stem}干）${si}${marker}`;
}

/** Compact, grounded text summary of a chart. Pure; safe for any object matching ZiweiChart shape. */
export function serializeChartFacts(chart: ZiweiChart, label = '命盘'): string {
  const bi = chart.birthInfo;
  const li = chart.lunarInfo;
  const lines: string[] = [`【${label}事实】（以下数据均来自排盘结果，分析时只能依据这些内容）`];

  const gender = bi?.gender === 'male' ? '男' : bi?.gender === 'female' ? '女' : '未知';
  lines.push(`姓名：${text(bi?.name, '未提供')}　性别：${gender}　阴阳：${text(chart.yinYangGender)}`);
  lines.push(`公历出生：${bi?.year}-${bi?.month}-${bi?.day} ${branchName(bi?.hour)}时`);
  if (bi?.province || bi?.city) lines.push(`出生地：${text(bi.province, '')}${text(bi.city, '')}`);
  if (li) {
    const leap = li.isLeapMonth ? '闰' : '';
    lines.push(`农历：${li.lunarYear}年 ${leap}${li.lunarMonth}月 ${li.lunarDay}日（年干支${stemName(li.yearStem)}${branchName(li.yearBranch)}）`);
  }
  if (Array.isArray(li?.fourPillars)) lines.push(`四柱（节气）：${li.fourPillars.map((pillar) => text(pillar)).join(' ')}`);
  if (Array.isArray(li?.fourPillarsLunar)) lines.push(`四柱（农历）：${li.fourPillarsLunar.map((pillar) => text(pillar)).join(' ')}`);

  lines.push(`五行局：${text(chart.wuxingJuName)}`);
  lines.push(`命宫：${branchName(chart.mingGongBranch)}　身宫：${branchName(chart.shenGongBranch)}　紫微星位：${branchName(chart.ziweiPos)}`);
  lines.push(`命主：${text(chart.mingZhu)}　身主：${text(chart.shenZhu)}`);
  lines.push(`当前年龄：${chart.currentAge}岁`);

  lines.push('十二宫：');
  for (const palace of chart.palaces) lines.push(palaceLine(palace));

  if (Array.isArray(chart.daXians) && chart.daXians.length) {
    lines.push('大限：');
    chart.daXians.forEach((d, i) => lines.push(daXianLine(d, i, chart.currentDaXianIndex)));
  }
  return lines.join('\n');
}
