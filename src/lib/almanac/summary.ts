import { getChineseAlmanac, getShanghaiClock } from './index.js';
import type { AlmanacInstant, ChineseAlmanac } from './types.js';

/** Compact daily digest for Shortcuts, widgets and other small screens. */
export interface AlmanacSummary {
  date: string;
  timeZone: 'Asia/Shanghai';
  /** True when computed for the current moment; false for an explicit `date`. */
  live: boolean;
  solar: string;
  weekday: string;
  lunar: string;
  zodiac: string;
  ganzhi: { year: string; month: string; day: string };
  yi: string[];
  ji: string[];
  clash: { animal: string; ganZhi: string; sha: string; text: string };
  officer: string;
  duty: { name: string; type: string; luck: string };
  mansion: { name: string; luck: string };
  directions: { wealth: string; joy: string; fortune: string };
  festivals: string[];
  solarTerm: {
    /** Set only on the day a term begins. */
    today: { name: string; time: string } | null;
    next: { name: string; date: string; time: string } | null;
  };
  /** Present only for live requests. */
  currentHour: { label: string; start: string; end: string; ganZhi: string; duty: string; type: string; luck: string } | null;
  /** Absolute time at which a live summary stops being current. */
  validUntil: string | null;
  /** One line, for notifications and small widgets. */
  brief: string;
  /** Multi-line plain text. */
  text: string;
  url: string;
  note: string;
  source: string;
}

export type AlmanacSummaryFormat = 'json' | 'text' | 'brief';

const PAGE_URL = 'https://www.yarrow.life/pro#almanac';
const NOTE = '传统历法民俗参考，不同历书可能有异，不构成个人运势或决策建议。';
const FORMATS: readonly AlmanacSummaryFormat[] = ['json', 'text', 'brief'];
const LIVE_CACHE_SECONDS = 300;
const DATED_CACHE_SECONDS = 3600;

const list = (items: string[]) => (items.length ? items.join('、') : '无');
const head = (items: string[], count: number) => (items.length > count ? `${items.slice(0, count).join('、')}等` : list(items));
const hm = (time: string) => time.slice(0, 5);

function buildSummary(almanac: ChineseAlmanac, live: { secondOfDay: number; nowMs: number } | null): { summary: AlmanacSummary; secondsLeft: number | null } {
  const { dateKey, solarTerms } = almanac;
  const termToday = solarTerms.today
    ? [solarTerms.previous, solarTerms.next].find(term => term?.dateKey === dateKey && term.name === solarTerms.today) ?? null
    : null;
  const festivals = [...almanac.festivals.solar, ...almanac.festivals.lunar, ...almanac.festivals.other];
  const clashText = `冲${almanac.clash.animal}(${almanac.clash.ganZhi}) 煞${almanac.clash.sha}`;
  const lunarText = `${almanac.ganzhi.year}年${almanac.lunar.label}`;

  let currentHour: AlmanacSummary['currentHour'] = null;
  let secondsLeft: number | null = null;
  let validUntil: string | null = null;
  if (live) {
    const minute = Math.floor(live.secondOfDay / 60);
    const hour = almanac.hours.find(item => item.startMinute <= minute && minute <= item.endMinute);
    if (hour) {
      currentHour = { label: hour.label, start: hour.start, end: hour.end, ganZhi: hour.ganZhi, duty: hour.duty.name, type: hour.duty.type, luck: hour.duty.luck };
      secondsLeft = Math.max(1, (hour.endMinute + 1) * 60 - live.secondOfDay);
      validUntil = new Date(Math.floor(live.nowMs / 1000) * 1000 + secondsLeft * 1000).toISOString();
    }
  }

  const lines = [
    `${almanac.solar.label} ${almanac.solar.weekdayText}`,
    `农历${lunarText} · 属${almanac.lunar.zodiac}`,
    `干支：${almanac.ganzhi.year}年 ${almanac.ganzhi.month}月 ${almanac.ganzhi.day}日`,
    `宜：${list(almanac.yi)}`,
    `忌：${list(almanac.ji)}`,
    `冲煞：${clashText}`,
    `值神：${almanac.duty.name}（${almanac.duty.type}·${almanac.duty.luck}） 建除：${almanac.officer}日`,
    `方位：财神${almanac.directions.wealth.direction} 喜神${almanac.directions.joy.direction} 福神${almanac.directions.fortune.direction}`,
  ];
  if (termToday) lines.push(`今日交节：${termToday.name}（${hm(termToday.time)}）`);
  else if (solarTerms.next) {
    const [, month, day] = solarTerms.next.dateKey.split('-').map(Number);
    lines.push(`下一节气：${solarTerms.next.name}（${month}月${day}日）`);
  }
  if (festivals.length) lines.push(`节日：${list(festivals)}`);
  if (currentHour) lines.push(`当前：${currentHour.label} ${currentHour.ganZhi}（${currentHour.start}–${currentHour.end}）${currentHour.duty}·${currentHour.type}·${currentHour.luck}`);
  lines.push('仅供民俗参考');

  const summary: AlmanacSummary = {
    date: dateKey, timeZone: 'Asia/Shanghai', live: live !== null,
    solar: almanac.solar.label, weekday: almanac.solar.weekdayText, lunar: lunarText, zodiac: almanac.lunar.zodiac,
    ganzhi: { ...almanac.ganzhi }, yi: [...almanac.yi], ji: [...almanac.ji],
    clash: { animal: almanac.clash.animal, ganZhi: almanac.clash.ganZhi, sha: almanac.clash.sha, text: clashText },
    officer: almanac.officer, duty: { ...almanac.duty },
    mansion: { name: almanac.mansion.name, luck: almanac.mansion.luck },
    directions: { wealth: almanac.directions.wealth.direction, joy: almanac.directions.joy.direction, fortune: almanac.directions.fortune.direction },
    festivals,
    solarTerm: {
      today: termToday ? { name: termToday.name, time: termToday.time } : null,
      next: solarTerms.next ? { name: solarTerms.next.name, date: solarTerms.next.dateKey, time: solarTerms.next.time } : null,
    },
    currentHour, validUntil,
    brief: `${almanac.lunar.label} ${almanac.ganzhi.day}日｜宜 ${head(almanac.yi, 4)}｜忌 ${head(almanac.ji, 4)}｜冲${almanac.clash.animal}煞${almanac.clash.sha}`,
    text: lines.join('\n'),
    url: PAGE_URL, note: NOTE, source: almanac.meta.source,
  };
  return { summary, secondsLeft };
}

/** Summary for the current Shanghai day, including the current hour segment. */
export function getAlmanacSummary(now: AlmanacInstant = Date.now()): AlmanacSummary {
  return liveSummary(now).summary;
}

function liveSummary(now: AlmanacInstant) {
  const clock = getShanghaiClock(now);
  const nowMs = now instanceof Date ? now.getTime() : now;
  return buildSummary(getChineseAlmanac(now), { secondOfDay: clock.hour * 3600 + clock.minute * 60 + clock.second, nowMs });
}

/** Summary for an explicit Shanghai civil date (`YYYY-MM-DD`); throws RangeError when invalid. */
export function getAlmanacSummaryForDate(dateKey: string): AlmanacSummary {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) throw new RangeError('Invalid date');
  const [year, month, day] = match.slice(1).map(Number);
  // Noon in Shanghai, so the instant can never fall on a neighbouring civil day.
  const noon = Date.UTC(year, month - 1, day, 4);
  const check = new Date(noon);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) throw new RangeError('Invalid date');
  const almanac = getChineseAlmanac(noon);
  if (almanac.dateKey !== dateKey) throw new RangeError('Invalid date');
  return buildSummary(almanac, null).summary;
}

function respond(method: string, status: number, body: string, contentType: string, cacheControl: string, extra: Record<string, string> = {}): Response {
  return new Response(method === 'HEAD' ? null : body, {
    status,
    headers: { 'Content-Type': contentType, 'Cache-Control': cacheControl, 'X-Content-Type-Options': 'nosniff', ...extra },
  });
}

function fail(method: string, format: AlmanacSummaryFormat, status: number, code: string, message: string, extra: Record<string, string> = {}): Response {
  return format === 'json'
    ? respond(method, status, JSON.stringify({ error: { code, message } }), 'application/json; charset=utf-8', 'no-store', extra)
    : respond(method, status, message, 'text/plain; charset=utf-8', 'no-store', extra);
}

/**
 * GET /api/almanac — read-only daily digest.
 * Query: `format=json|text|brief` (default json), optional `date=YYYY-MM-DD` (Shanghai civil date, 1900–2100).
 */
export function handleAlmanacSummaryRequest(request: Request, now: AlmanacInstant = Date.now()): Response {
  const method = request.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') return fail('GET', 'json', 405, 'method_not_allowed', '仅支持 GET 请求', { Allow: 'GET, HEAD' });

  const params = new URL(request.url).searchParams;
  const requested = params.get('format') ?? 'json';
  const format = FORMATS.find(item => item === requested);
  if (!format) return fail(method, 'json', 400, 'invalid_format', 'format 仅支持 json、text、brief');

  const dateKey = params.get('date');
  let summary: AlmanacSummary;
  let cacheSeconds: number;
  try {
    if (dateKey === null) {
      const result = liveSummary(now);
      summary = result.summary;
      cacheSeconds = Math.min(LIVE_CACHE_SECONDS, result.secondsLeft ?? 60);
    } else {
      summary = getAlmanacSummaryForDate(dateKey);
      cacheSeconds = DATED_CACHE_SECONDS;
    }
  } catch (error) {
    if (error instanceof RangeError && dateKey !== null) return fail(method, format, 400, 'invalid_date', 'date 需为 1900–2100 年间的有效日期，格式 YYYY-MM-DD');
    return fail(method, format, 500, 'unavailable', '黄历摘要暂时无法生成，请稍后再试');
  }

  // Shared caches may hold a response only until the next hour-segment or day boundary.
  const cacheControl = `public, max-age=0, s-maxage=${cacheSeconds}`;
  if (format === 'json') return respond(method, 200, JSON.stringify(summary), 'application/json; charset=utf-8', cacheControl);
  return respond(method, 200, format === 'text' ? summary.text : summary.brief, 'text/plain; charset=utf-8', cacheControl);
}
