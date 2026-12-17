/**
 * Browser-only Bazi facts and explicitly named reference rules.
 * Scoring port adapted from new1234cq/bazi-pro (MIT, copyright Minervaowl).
 * See third_party/bazi-pro.LICENSE.txt and integration-manifest.json.
 */
import { Solar } from 'lunar-javascript';
import tables from './reference-tables.json';
import type { BirthInfo } from '@/lib/ziwei/types';
import { calculateTrueSolarTime, formatTrueSolarClock, isValidGregorianDate, shiftGregorianDate } from '@/lib/ziwei/true-solar-time';

export type TimeStandard = 'civil' | 'solar';
export interface Pillar { position: string; ganzhi: string; stem: string; branch: string; tenGod: string; hidden: { stem: string; qi: string; tenGod: string }[] }
export interface Evidence { label: string; detail: string; score: number }
export interface BaziAnalysis {
  pillars: Pillar[]; civilPillars: string[]; solarPillars: string[]; dayMaster: string; element: string;
  inputClock: string; selectedClock: string; standard: TimeStandard; correction: number;
  changedPillars: boolean; hasLongitude: boolean; season: string; seasonStatus: string;
  stage: string; stageScore: number; rootScore: number; supportScore: number;
  roots: Evidence[]; support: Evidence[]; referenceVerdict: string; synthesis: string;
  warnings: string[]; climate: { stems: string[]; query: string; presence: string[] };
  relations: { label: string; detail: string }[];
}

const elements = tables.stemElements as Record<string, string>;
const hiddenTable = tables.hiddenStems as Record<string, string[][]>;
const stages = tables.stages as Record<string, Record<string, string>>;
const stageScores = tables.stageScores as Record<string, number>;
const rootWeights = tables.rootWeights as Record<string, number>;
const tenGods = tables.tenGods as Record<string, string>;
const climate = tables.climate as Record<string, string[]>;
const yinElement: Record<string, string> = { 木: '水', 火: '木', 土: '火', 金: '土', 水: '金' };
const positions = ['年柱', '月柱', '日柱', '时柱'];
const seasons: Record<string, string> = { 寅: '春', 卯: '春', 巳: '夏', 午: '夏', 申: '秋', 酉: '秋', 亥: '冬', 子: '冬', 辰: '季土', 未: '季土', 戌: '季土', 丑: '季土' };
const seasonStatus: Record<string, Record<string, string>> = {
  春: { 木: '旺', 火: '相', 水: '休', 金: '囚', 土: '死' },
  夏: { 火: '旺', 土: '相', 木: '休', 水: '囚', 金: '死' },
  秋: { 金: '旺', 水: '相', 土: '休', 火: '囚', 木: '死' },
  冬: { 水: '旺', 木: '相', 金: '休', 土: '囚', 火: '死' },
  季土: { 土: '旺', 金: '相', 火: '休', 木: '囚', 水: '死' },
};
const monthNames: Record<string, string> = { 寅: '正月', 卯: '二月', 辰: '三月', 巳: '四月', 午: '五月', 未: '六月', 申: '七月', 酉: '八月', 戌: '九月', 亥: '十月', 子: '十一月', 丑: '十二月' };
const round = (x: number) => Math.round(x * 100) / 100;

/** Faithful base decision tree; the upstream percentage >=75 override is intentionally excluded. */
export function referenceStrength(a: number, b: number, c: number): string {
  if (a >= 3 && b >= 3 && c >= 6) return '极旺';
  if (a <= -2 && b < 1.5 && c <= 1) return '极弱';
  if (a <= -1 && b < 1 && c <= 0.5) return '极弱';
  if (a >= 2 && b >= 3 && c >= 4) return '身旺';
  if (a >= 2 && b >= 3 && c < 4) return '偏旺';
  if (a >= 2 && b < 3 && c >= 4) return '偏旺';
  if (a >= 2 && b < 3 && c < 4) return '中和偏旺';
  if (a <= 0 && b < 1.5 && c < 2) return '身弱';
  if (a <= -1 && b < 1.5) return '身弱';
  if (a >= 0 && a <= 1 && b >= 3 && c >= 4) return '中和偏旺';
  if (a >= 0 && a <= 1 && b < 1.5 && c < 2) return '身弱';
  if (a >= -1 && a <= 1 && b >= 1.5 && b < 3 && c >= 10) return '中和偏旺';
  if (a >= -1 && a <= 1 && b >= 1.5 && b < 3 && c < 1) return '中和偏弱';
  if (a >= 1 && b >= 1.5 && c >= 2) return '中和偏旺';
  if (a <= 0 && b < 3 && c < 4) return '中和偏弱';
  return '中和';
}

function fourPillars(y: number, m: number, d: number, h: number, minute: number, second = 0): string[] {
  const ec = Solar.fromYmdHms(y, m, d, h, minute, second).getLunar().getEightChar();
  ec.setSect(2); // Day pillar changes at midnight; no reuse of Ziwei's late-Zi day convention.
  return [ec.getYear(), ec.getMonth(), ec.getDay(), ec.getTime()];
}

function relationFacts(pillars: Pillar[]) {
  const facts: { label: string; detail: string }[] = [];
  const pairs: [string, string, string][] = [['子午', '冲', '这两支在地支盘上相对，称为六冲。'], ['丑未', '冲', '这两支在地支盘上相对，称为六冲。'], ['寅申', '冲', '这两支在地支盘上相对，称为六冲。'], ['卯酉', '冲', '这两支在地支盘上相对，称为六冲。'], ['辰戌', '冲', '这两支在地支盘上相对，称为六冲。'], ['巳亥', '冲', '这两支在地支盘上相对，称为六冲。'], ['子丑', '合', '这两支是六合，彼此呼应。'], ['寅亥', '合', '这两支是六合，彼此呼应。'], ['卯戌', '合', '这两支是六合，彼此呼应。'], ['辰酉', '合', '这两支是六合，彼此呼应。'], ['巳申', '合', '这两支是六合，彼此呼应。'], ['午未', '合', '这两支是六合，彼此呼应。']];
  for (let i = 0; i < pillars.length; i++) for (let j = i + 1; j < pillars.length; j++) {
    const a = pillars[i], b = pillars[j];
    for (const [pair, name, detail] of pairs) if (pair.includes(a.branch) && pair.includes(b.branch) && a.branch !== b.branch) facts.push({ label: `${a.position}${a.branch}、${b.position}${b.branch}${name}`, detail });
  }
  for (const [trio, element] of [['申子辰', '水'], ['亥卯未', '木'], ['寅午戌', '火'], ['巳酉丑', '金']]) {
    const present = [...trio].filter(z => pillars.some(p => p.branch === z));
    if (present.length === 3) facts.push({ label: `${trio}三合三支齐备`, detail: `三支齐聚，对应传统三合中的${element}局。` });
    else if (present.length === 2) facts.push({ label: `${present.join('、')}为三合中的两支`, detail: `再遇到「${[...trio].filter(z => !present.includes(z)).join('')}」，三支就凑齐了。` });
  }
  return facts;
}

export function analyzeBazi(info: BirthInfo, standard: TimeStandard = 'solar'): BaziAnalysis {
  const raw = info.origInput;
  if (!raw || info.timeUnknown) throw new Error('需要原始公历日期和准确钟表时间；不能用时辰中点代替。');
  if (!isValidGregorianDate(raw.year, raw.month, raw.day) || !Number.isInteger(raw.clockHour) || raw.clockHour < 0 || raw.clockHour > 23 || !Number.isInteger(raw.clockMinute) || raw.clockMinute < 0 || raw.clockMinute > 59) throw new Error('出生日期或钟表时间不合法。');
  const solar = calculateTrueSolarTime({ ...raw, longitude: info.longitude });
  const solarDate = shiftGregorianDate(raw, solar.dayOffset);
  const civilPillars = fourPillars(raw.year, raw.month, raw.day, raw.clockHour, raw.clockMinute);
  const corrected = fourPillars(solarDate.year, solarDate.month, solarDate.day, solar.hour, solar.minute, solar.second);
  // Solar longitude changes local day/hour; astronomical solar-term boundaries are evaluated at the actual civil instant.
  const solarPillars = [civilPillars[0], civilPillars[1], corrected[2], corrected[3]];
  const chosen = standard === 'solar' ? solarPillars : civilPillars;
  const dm = chosen[2][0], element = elements[dm];
  const pillars: Pillar[] = chosen.map((ganzhi, i) => ({ position: positions[i], ganzhi, stem: ganzhi[0], branch: ganzhi[1], tenGod: i === 2 ? '日主' : tenGods[dm + ganzhi[0]], hidden: hiddenTable[ganzhi[1]].map(([stem, qi]) => ({ stem, qi, tenGod: tenGods[dm + stem] })) }));
  const roots: Evidence[] = [], support: Evidence[] = [];
  for (const [i, p] of pillars.entries()) {
    if (i !== 2 && [element, yinElement[element]].includes(elements[p.stem])) support.push({ label: `${p.position}天干${p.stem}`, detail: p.tenGod, score: i === 1 || i === 3 ? 2 : 1 });
    for (const h of p.hidden) {
      if (elements[h.stem] === element) roots.push({ label: `${p.position}${p.branch}藏${h.stem}`, detail: h.qi, score: rootWeights[h.qi] });
      if ([element, yinElement[element]].includes(elements[h.stem])) support.push({ label: `${p.position}${p.branch}藏${h.stem}`, detail: `${h.qi} · ${h.tenGod}`, score: h.qi === '本气' ? 1 : h.qi === '中气' ? 0.5 : 0.3 });
    }
  }
  const stage = stages[dm][pillars[1].branch], stageScore = stageScores[stage];
  const rootScore = round(roots.reduce((a, b) => a + b.score, 0));
  const supportScore = round(support.reduce((a, b) => a + b.score, 0));
  const season = seasons[pillars[1].branch];
  const warnings: string[] = [];
  if (!solar.corrected) warnings.push('这张盘用的是北京时间。选好出生城市，就可以对照当地的真太阳时。');
  if (raw.year >= 1986 && raw.year <= 1991 && raw.month >= 4 && raw.month <= 9) warnings.push('该年代部分日期实行夏令时。当前按输入为东八区标准时处理；若是夏令时钟表读数，应先确认并减一小时。');
  if (raw.year < 1949) warnings.push('早年地方时与时区有历史差异，当前统一按东八区标准时计算。');
  const changedPillars = civilPillars.join('') !== solarPillars.join('');
  if (changedPillars) warnings.push('北京时间和当地真太阳时落在不同的时段，下面列出了两种排法。');
  const climateStems = climate[dm + pillars[1].branch] ?? [];
  const climatePresence = climateStems.map(stem => `${stem}${elements[stem]}：${pillars.some(p => p.stem === stem) ? '天干有出现' : pillars.some(p => p.hidden.some(h => h.stem === stem)) ? '仅在藏干出现' : '原局未见'}`);
  const synthesis = rootScore === 0 && supportScore >= 2
    ? `日主${dm}${element}在地支里少了同五行的根，身旁还有印比相生相伴。`
    : roots.length ? `日主${dm}${element}在地支里有 ${roots.length} 处根基。再看看${pillars[1].branch}月的时节和印比生扶，就能读懂这份强弱判断。`
    : `日主${dm}${element}在地支里同气的根基较少，印比生扶也少，所以盘面更偏向温和生扶。`;
  const inputClock = `${raw.year}-${String(raw.month).padStart(2, '0')}-${String(raw.day).padStart(2, '0')} ${String(raw.clockHour).padStart(2, '0')}:${String(raw.clockMinute).padStart(2, '0')}`;
  return { pillars, civilPillars, solarPillars, dayMaster: dm, element, inputClock, selectedClock: standard === 'solar' ? `${solarDate.year}-${String(solarDate.month).padStart(2, '0')}-${String(solarDate.day).padStart(2, '0')} ${formatTrueSolarClock(solar, true)}` : inputClock,
    standard, correction: solar.totalCorrectionMinutes, hasLongitude: solar.corrected, changedPillars, season, seasonStatus: seasonStatus[season][element], stage, stageScore, rootScore, supportScore, roots, support,
    referenceVerdict: referenceStrength(stageScore, rootScore, supportScore), synthesis, warnings,
    climate: { stems: climateStems, query: `${monthNames[pillars[1].branch]}${dm}${element}`, presence: climatePresence }, relations: relationFacts(pillars) };
}

export function baziReport(a: BaziAnalysis): string {
  return ['八字 · 本地依据报告', `原始钟表：${a.inputClock}（东八区标准时）`, `所选时标：${a.standard === 'solar' ? '真太阳时' : '北京时间'} ${a.selectedClock}`, `四柱：${a.pillars.map(p => p.ganzhi).join(' ')}`, `日主：${a.dayMaster}${a.element}`,
    ...a.pillars.map(p => `${p.position} ${p.ganzhi} ${p.tenGod}；藏干：${p.hidden.map(h => `${h.stem} ${h.qi} ${h.tenGod}`).join('、')}`),
    `季节：${a.season}；${a.element}为${a.seasonStatus}（旺相休囚死简表）`, `十二长生：${a.stage}；参考分${a.stageScore}`, `根气参考分${a.rootScore}；生扶参考分${a.supportScore}`, `bazi-pro三项基础参考：${a.referenceVerdict}（综合月令、根气与生扶）`,
    a.synthesis, '根气：', ...a.roots.map(r => `${r.label} ${r.detail} ${r.score}`), '生扶：', ...a.support.map(r => `${r.label} ${r.detail} ${r.score}`), '调候查表：' + a.climate.stems.join('、') + '。调候看出生月份的寒暖燥湿。', ...a.climate.presence,
    '关系：', ...a.relations.map(r => `${r.label}：${r.detail}`), ...a.warnings,
    '来源：6tail/lunar-javascript；new1234cq/bazi-pro MIT（strength.py 基础分支、branches.py、constants.py、tiaohou.py，已作本地适配）'].join('\n');
}
