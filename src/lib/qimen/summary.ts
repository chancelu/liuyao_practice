import { paipanQimen } from './engine.js';
import type { QimenChart } from './engine.js';
import { PALACE, STAR_OF, GATE_OF, GOD_DESC, QI_YI_LABEL } from './constants.js';
import { solarCorrection } from '../geo/solarTime.js';

/** Compact qimen chart digest for widgets and Shortcuts. */
export interface QimenSummary {
  /** Instant the chart was cast for, in Beijing standard time. */
  clock: string;
  timeZone: 'Asia/Shanghai';
  /** True when cast for the current moment. */
  live: boolean;
  trueSolar: {
    applied: boolean;
    longitude: number | null;
    /** Minutes added to Beijing time; null when not applied. */
    offsetMinutes: number | null;
    /** The corrected instant actually fed to the engine. */
    clock: string;
  };
  ganzhi: { year: string; month: string; day: string; hour: string };
  jieqi: string;
  dun: '阳' | '阴';
  yuan: '上元' | '中元' | '下元';
  ju: number;
  juLabel: string;
  xun: string;
  xunYi: string;
  zhifu: { star: string; gate: string; palace: number; palaceName: string };
  palaces: QimenSummaryPalace[];
  /** Hour-segment validity of a live chart. */
  hour: { branch: string; start: string; end: string };
  validUntil: string | null;
  patterns: string[];
  wubu: boolean;
  fuyinFanyin: string[];
  /** One line, for notifications and small widgets. */
  brief: string;
  /** Multi-line plain text, 3×3 board included. */
  text: string;
  url: string;
  note: string;
  source: string;
}

export interface QimenSummaryPalace {
  num: number;
  name: string;
  gua: string;
  direction: string;
  star: string;
  starLuck: string;
  gate: string;
  gateLuck: string;
  god: string;
  godLuck: string;
  tianGan: string;
  diGan: string;
  jiGan: string;
  diGanLabel: string;
  kong: boolean;
  horse: boolean;
  flags: string[];
}

export type QimenSummaryFormat = 'json' | 'text' | 'brief';

const PAGE_URL = 'https://www.yarrow.life/pro#qimen';
const NOTE = '时家转盘奇门·拆补法定局，节气用近似公式（误差±1天），交节当日请自行核对；供学习研究参考。';
const SOURCE = '《烟波钓叟歌》《遁甲演义》《奇门遁甲统宗》《神奇之门》';
const FORMATS: readonly QimenSummaryFormat[] = ['json', 'text', 'brief'];
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
/** Board reading order: 巽4 离9 坤2 / 震3 中5 兑7 / 艮8 坎1 乾6. */
const BOARD = [4, 9, 2, 3, 5, 7, 8, 1, 6];
const MAX_CACHE_SECONDS = 300;

const pad = (value: number) => String(value).padStart(2, '0');

/** Wall-clock fields of an instant in Asia/Shanghai. */
function shanghaiParts(nowMs: number) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Shanghai', hour12: false,
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(nowMs));
  const field = (type: string) => Number(parts.find(part => part.type === type)!.value);
  const hour = field('hour');
  return { year: field('year'), month: field('month'), day: field('day'), hour: hour === 24 ? 0 : hour, minute: field('minute'), second: field('second') };
}

/** Builds a Date whose *local* fields equal the given Beijing wall clock, so the engine reads them back unchanged. */
function asEngineDate(p: { year: number; month: number; day: number; hour: number; minute: number }): Date {
  return new Date(p.year, p.month - 1, p.day, p.hour, p.minute, 0, 0);
}

const stamp = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** Start hour of the two-hour segment a branch covers; 子 spans 23:00–01:00. */
function hourWindow(branch: string): { start: string; end: string } {
  const index = BRANCHES.indexOf(branch);
  const start = (index * 2 + 23) % 24;
  return { start: `${pad(start)}:00`, end: `${pad((start + 2) % 24)}:00` };
}

const luckOf = (nature?: string) => nature ?? '平';

function toPalace(chart: QimenChart, num: number): QimenSummaryPalace {
  const palace = chart.palaces[num - 1];
  const def = PALACE[num];
  return {
    num, name: def.name, gua: def.gua, direction: def.direction,
    star: palace.star, starLuck: luckOf(STAR_OF[palace.star]?.nature),
    gate: palace.gate, gateLuck: luckOf(GATE_OF[palace.gate]?.nature),
    god: palace.god, godLuck: luckOf(GOD_DESC[palace.god]?.nature),
    tianGan: palace.tianGan, diGan: palace.diGan, jiGan: palace.jiGan,
    diGanLabel: QI_YI_LABEL[palace.diGan] ?? '',
    kong: palace.kong, horse: palace.horse, flags: [...palace.flags],
  };
}

/** One board cell as plain text, e.g. 「巽4 辅/杜 六合 乙+壬」. */
function cellText(p: QimenSummaryPalace): string {
  if (p.num === 5) return `中5 ${p.diGan}寄坤`;
  const marks = [p.kong ? '空' : '', p.horse ? '马' : ''].filter(Boolean).join('');
  const star = p.star.replace('天', '');
  const gate = p.gate.replace('门', '');
  return `${p.gua}${p.num} ${star}/${gate} ${p.god} ${p.tianGan}+${p.diGan}${p.jiGan ? `寄${p.jiGan}` : ''}${marks ? ` ${marks}` : ''}`;
}

function buildSummary(chart: QimenChart, options: {
  beijing: Date; engineDate: Date; live: boolean; longitude: number | null; offsetMinutes: number | null; nowMs: number | null; secondOfMinute: number;
}): { summary: QimenSummary; secondsLeft: number | null } {
  const palaces = Array.from({ length: 9 }, (_unused, index) => toPalace(chart, index + 1));
  const byNum = (num: number) => palaces[num - 1];
  const window = hourWindow(chart.ganzhi.hourBranch);
  const juLabel = `${chart.dun}遁${chart.ju}局`;

  const fuyinFanyin: string[] = [];
  if (chart.starFuyin) fuyinFanyin.push('星伏吟');
  if (chart.starFanyin) fuyinFanyin.push('星反吟');
  if (chart.gateFuyin) fuyinFanyin.push('门伏吟');
  if (chart.gateFanyin) fuyinFanyin.push('门反吟');

  // Validity: a live chart stands until the next hour-segment boundary on the corrected clock.
  // engineDate is truncated to the minute, so the seconds already elapsed are added back here.
  let secondsLeft: number | null = null;
  let validUntil: string | null = null;
  if (options.live && options.nowMs !== null) {
    const next = new Date(options.engineDate.getTime());
    const hour = next.getHours();
    // Segment boundaries sit on odd hours (23:00, 01:00, 03:00 …); 子时 spans midnight.
    next.setHours(hour + (hour % 2 === 0 ? 1 : 2), 0, 0, 0);
    const elapsed = next.getTime() - options.engineDate.getTime() - options.secondOfMinute * 1000;
    secondsLeft = Math.max(1, Math.round(elapsed / 1000));
    validUntil = new Date(Math.floor(options.nowMs / 1000) * 1000 + secondsLeft * 1000).toISOString();
  }

  const zhifuPalace = chart.zhifuDstPalace;
  const lines = [
    `${stamp(options.beijing)} ${chart.ganzhi.hourBranch}时`,
    `干支：${chart.ganzhi.year}年 ${chart.ganzhi.month}月 ${chart.ganzhi.day}日 ${chart.ganzhi.hour}时`,
    `定局：${chart.jieqi}·${chart.yuan} ${juLabel}`,
    `值符：${chart.zhifuStar} 值使：${chart.zhifuGate}（落${PALACE[zhifuPalace].name}）`,
    `旬首：${chart.xun}旬 遁${chart.xunYi}`,
  ];
  if (options.offsetMinutes !== null) {
    const sign = options.offsetMinutes >= 0 ? '+' : '−';
    lines.push(`真太阳时：经度${options.longitude!.toFixed(2)}° ${sign}${Math.abs(options.offsetMinutes).toFixed(0)}分钟`);
  }
  lines.push('');
  for (let row = 0; row < 3; row++) {
    lines.push(BOARD.slice(row * 3, row * 3 + 3).map(num => cellText(byNum(num))).join(' ｜ '));
  }
  // chart.geju already carries 伏吟/反吟 and 五不遇时, which have their own fields; keep them out of 格局.
  const shortPatterns = chart.geju
    .map(item => item.replace(/（.*/, ''))
    .filter(item => !fuyinFanyin.includes(item) && !item.startsWith('五不遇时'));
  const tail: string[] = [];
  if (fuyinFanyin.length) tail.push(`盘象：${fuyinFanyin.join('、')}`);
  if (chart.wubu) tail.push('五不遇时（宜暂缓）');
  if (shortPatterns.length) tail.push(`格局：${shortPatterns.join('、')}`);
  if (tail.length) { lines.push(''); lines.push(...tail); }
  lines.push('仅供学习研究参考');

  const zhifuCell = byNum(zhifuPalace);
  const summary: QimenSummary = {
    clock: stamp(options.beijing), timeZone: 'Asia/Shanghai', live: options.live,
    trueSolar: {
      applied: options.offsetMinutes !== null,
      longitude: options.longitude,
      offsetMinutes: options.offsetMinutes === null ? null : Math.round(options.offsetMinutes * 10) / 10,
      clock: stamp(options.engineDate),
    },
    ganzhi: { year: chart.ganzhi.year, month: chart.ganzhi.month, day: chart.ganzhi.day, hour: chart.ganzhi.hour },
    jieqi: chart.jieqi, dun: chart.dun, yuan: chart.yuan, ju: chart.ju, juLabel,
    xun: chart.xun, xunYi: chart.xunYi,
    zhifu: { star: chart.zhifuStar, gate: chart.zhifuGate, palace: zhifuPalace, palaceName: PALACE[zhifuPalace].name },
    palaces,
    hour: { branch: chart.ganzhi.hourBranch, start: window.start, end: window.end },
    validUntil,
    patterns: shortPatterns,
    wubu: chart.wubu,
    fuyinFanyin,
    brief: `${juLabel}｜${chart.ganzhi.hour}时｜值符${chart.zhifuStar} 值使${chart.zhifuGate}｜${zhifuCell.gua}${zhifuCell.num}宫`,
    text: lines.join('\n'),
    url: PAGE_URL, note: NOTE, source: SOURCE,
  };
  return { summary, secondsLeft };
}

export interface QimenSummaryOptions {
  /** Longitude in degrees east, for true solar time; omit to use Beijing standard time. */
  longitude?: number | null;
}

/** Chart for the current moment, optionally corrected to true solar time. */
export function getQimenSummary(nowMs: number = Date.now(), options: QimenSummaryOptions = {}): QimenSummary {
  return liveSummary(nowMs, options).summary;
}

function liveSummary(nowMs: number, options: QimenSummaryOptions) {
  const parts = shanghaiParts(nowMs);
  return castChart(asEngineDate(parts), { live: true, nowMs, longitude: options.longitude ?? null, secondOfMinute: parts.second });
}

function castChart(beijing: Date, context: { live: boolean; nowMs: number | null; longitude: number | null; secondOfMinute?: number }) {
  let engineDate = beijing;
  let offsetMinutes: number | null = null;
  if (context.longitude !== null) {
    const corrected = solarCorrection(beijing, context.longitude);
    engineDate = corrected.corrected;
    offsetMinutes = corrected.offsetMin;
  }
  const chart = paipanQimen(engineDate);
  return buildSummary(chart, {
    beijing, engineDate, live: context.live, longitude: context.longitude, offsetMinutes,
    nowMs: context.nowMs, secondOfMinute: context.secondOfMinute ?? 0,
  });
}

/** Chart for an explicit Beijing wall clock (`YYYY-MM-DD` + `HH:mm`); throws RangeError when invalid. */
export function getQimenSummaryForTime(dateKey: string, time: string, options: QimenSummaryOptions = {}): QimenSummary {
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  const clock = /^(\d{2}):(\d{2})$/.exec(time);
  if (!date || !clock) throw new RangeError('Invalid time');
  const [year, month, day] = date.slice(1).map(Number);
  const [hour, minute] = clock.slice(1).map(Number);
  if (year < 1901 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) throw new RangeError('Invalid time');
  const beijing = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (beijing.getFullYear() !== year || beijing.getMonth() !== month - 1 || beijing.getDate() !== day) throw new RangeError('Invalid time');
  return castChart(beijing, { live: false, nowMs: null, longitude: options.longitude ?? null }).summary;
}

function respond(method: string, status: number, body: string, contentType: string, cacheControl: string, extra: Record<string, string> = {}): Response {
  return new Response(method === 'HEAD' ? null : body, {
    status,
    headers: { 'Content-Type': contentType, 'Cache-Control': cacheControl, 'X-Content-Type-Options': 'nosniff', ...extra },
  });
}

function fail(method: string, format: QimenSummaryFormat, status: number, code: string, message: string, extra: Record<string, string> = {}): Response {
  return format === 'json'
    ? respond(method, status, JSON.stringify({ error: { code, message } }), 'application/json; charset=utf-8', 'no-store', extra)
    : respond(method, status, message, 'text/plain; charset=utf-8', 'no-store', extra);
}

/**
 * GET /api/qimen — read-only chart digest for the current hour segment.
 * Query: `format=json|text|brief` (default json), optional `lng` (−180…180, true solar time),
 * optional `date=YYYY-MM-DD` + `time=HH:mm` (Beijing wall clock, 1901–2100).
 */
export function handleQimenSummaryRequest(request: Request, now: number = Date.now()): Response {
  const method = request.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') return fail('GET', 'json', 405, 'method_not_allowed', '仅支持 GET 请求', { Allow: 'GET, HEAD' });

  const params = new URL(request.url).searchParams;
  const requested = params.get('format') ?? 'json';
  const format = FORMATS.find(item => item === requested);
  if (!format) return fail(method, 'json', 400, 'invalid_format', 'format 仅支持 json、text、brief');

  const rawLng = params.get('lng');
  let longitude: number | null = null;
  if (rawLng !== null) {
    const parsed = Number(rawLng);
    if (!Number.isFinite(parsed) || parsed < -180 || parsed > 180) return fail(method, format, 400, 'invalid_lng', 'lng 需为 −180 到 180 之间的经度数值');
    longitude = parsed;
  }

  const dateKey = params.get('date');
  const time = params.get('time');
  if (dateKey === null && time !== null) return fail(method, format, 400, 'invalid_time', 'time 需与 date 一同提供');

  let summary: QimenSummary;
  let cacheSeconds: number;
  try {
    if (dateKey === null) {
      const result = liveSummary(now, { longitude });
      summary = result.summary;
      cacheSeconds = Math.min(MAX_CACHE_SECONDS, result.secondsLeft ?? 60);
    } else {
      summary = getQimenSummaryForTime(dateKey, time ?? '00:00', { longitude });
      cacheSeconds = 3600;
    }
  } catch (error) {
    if (error instanceof RangeError && dateKey !== null) return fail(method, format, 400, 'invalid_time', 'date 需为 1901–2100 年间的有效日期（YYYY-MM-DD），time 格式 HH:mm');
    return fail(method, format, 500, 'unavailable', '奇门盘暂时无法生成，请稍后再试');
  }

  const cacheControl = `public, max-age=0, s-maxage=${cacheSeconds}`;
  if (format === 'json') return respond(method, 200, JSON.stringify(summary), 'application/json; charset=utf-8', cacheControl);
  return respond(method, 200, format === 'text' ? summary.text : summary.brief, 'text/plain; charset=utf-8', cacheControl);
}
