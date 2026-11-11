import { afterEach, describe, expect, it } from 'vitest';
import { I18n } from 'lunar-javascript';
import handler, { config } from '../api/almanac';
import { getChineseAlmanac } from '../src/lib/almanac';
import { getAlmanacSummary, getAlmanacSummaryForDate, handleAlmanacSummaryRequest } from '../src/lib/almanac/summary';

const initial = I18n.getLanguage();
afterEach(() => { I18n.setLanguage(initial); });

const ENDPOINT = 'https://example.test/api/almanac';
const AFTERNOON = Date.parse('2026-11-11T09:45:00Z'); // 17:45 in Shanghai
const get = (query = '', now = AFTERNOON, method = 'GET') => handleAlmanacSummaryRequest(new Request(`${ENDPOINT}${query}`, { method }), now);

describe('daily almanac summary', () => {
  it('condenses the full almanac without changing any value', () => {
    const full = getChineseAlmanac(AFTERNOON);
    const summary = getAlmanacSummary(AFTERNOON);
    expect(summary).toMatchObject({
      date: '2026-11-11', timeZone: 'Asia/Shanghai', live: true,
      solar: '2026年11月11日', weekday: '星期三', lunar: '丙午年十月初三', zodiac: '马',
      ganzhi: { year: '丙午', month: '己亥', day: '己丑' },
      clash: { animal: '羊', ganZhi: '癸未', sha: '东', text: '冲羊(癸未) 煞东' },
      officer: '满', duty: { name: '玉堂', type: '黄道', luck: '吉' },
      directions: { wealth: '正北', joy: '东北', fortune: '正北' },
      festivals: ['光棍节'],
      solarTerm: { today: null, next: { name: '小雪', date: '2026-11-22', time: '15:23:21' } },
      url: 'https://www.yarrow.life/pro#almanac', source: 'lunar-javascript 1.7.7',
    });
    expect(summary.yi).toEqual(full.yi); expect(summary.yi).toHaveLength(7);
    expect(summary.ji).toEqual(full.ji); expect(summary.ji).toHaveLength(12);
    expect(summary.mansion).toEqual({ name: full.mansion.name, luck: full.mansion.luck });
    expect(JSON.parse(JSON.stringify(summary))).toEqual(summary);
  });

  it('reports the current hour segment and when it stops being current', () => {
    const summary = getAlmanacSummary(AFTERNOON);
    expect(summary.currentHour).toEqual({ label: '酉时', start: '17:00', end: '18:59', ganZhi: '癸酉', duty: '勾陈', type: '黑道', luck: '凶' });
    expect(summary.validUntil).toBe('2026-11-11T11:00:00.000Z');

    const lateZi = getAlmanacSummary(Date.parse('2026-11-11T15:59:30.400Z'));
    expect(lateZi.date).toBe('2026-11-11');
    expect(lateZi.currentHour).toMatchObject({ label: '晚子时', start: '23:00', end: '23:59' });
    expect(lateZi.validUntil).toBe('2026-11-11T16:00:00.000Z');

    const earlyZi = getAlmanacSummary(Date.parse('2026-11-11T16:00:00Z'));
    expect(earlyZi.date).toBe('2026-11-12');
    expect(earlyZi.ganzhi.day).toBe('庚寅');
    expect(earlyZi.currentHour).toMatchObject({ label: '早子时', start: '00:00', end: '00:59' });
    expect(earlyZi.validUntil).toBe('2026-11-11T17:00:00.000Z');
  });

  it('writes readable multi-line text and a one-line brief', () => {
    const summary = getAlmanacSummary(AFTERNOON);
    expect(summary.text.split('\n')).toEqual([
      '2026年11月11日 星期三',
      '农历丙午年十月初三 · 属马',
      '干支：丙午年 己亥月 己丑日',
      '宜：开光、裁衣、安门、会亲友、安床、结网、理发',
      '忌：嫁娶、冠笄、出行、祈福、安葬、伐木、入宅、移徙、出火、栽种、动土、上梁',
      '冲煞：冲羊(癸未) 煞东',
      '值神：玉堂（黄道·吉） 建除：满日',
      '方位：财神正北 喜神东北 福神正北',
      '下一节气：小雪（11月22日）',
      '节日：光棍节',
      '当前：酉时 癸酉（17:00–18:59）勾陈·黑道·凶',
      '仅供民俗参考',
    ]);
    expect(summary.brief).toBe('十月初三 己丑日｜宜 开光、裁衣、安门、会亲友等｜忌 嫁娶、冠笄、出行、祈福等｜冲羊煞东');
    expect(summary.text + summary.brief).not.toMatch(/Favorable|Beginning|undefined|null|NaN/);
  });

  it('handles term days, leap months and festivals for explicit dates', () => {
    const solstice = getAlmanacSummaryForDate('2026-06-21');
    expect(solstice).toMatchObject({ date: '2026-06-21', live: false, currentHour: null, validUntil: null });
    expect(solstice.solarTerm.today).toEqual({ name: '夏至', time: '16:24:30' });
    expect(solstice.text).toContain('今日交节：夏至（16:24）');
    expect(solstice.text).not.toContain('下一节气');
    expect(solstice.text).not.toContain('当前：');
    expect(solstice.festivals).toEqual(['父亲节', '国际瑜伽日']);

    // A term that begins before noon is still reported as today's.
    const spring = getAlmanacSummaryForDate('2026-02-04');
    expect(spring.solarTerm.today).toEqual({ name: '立春', time: '04:02:08' });
    expect(spring.text).toContain('今日交节：立春（04:02）');

    const leap = getAlmanacSummaryForDate('2025-07-30');
    expect(leap.lunar).toBe('乙巳年闰六月初六');
    expect(leap.brief.startsWith('闰六月初六 庚子日｜')).toBe(true);

    const newYear = getAlmanacSummaryForDate('2026-02-17');
    expect(newYear.lunar).toBe('丙午年正月初一');
    expect(newYear.text).toContain('节日：春节');
    expect(newYear.brief).toContain('｜忌 嫁娶、入宅｜');
  });

  it('accepts the supported range edges and rejects everything else', () => {
    expect(getAlmanacSummaryForDate('1900-01-31').date).toBe('1900-01-31');
    expect(getAlmanacSummaryForDate('2100-12-31').date).toBe('2100-12-31');
    for (const bad of ['2026-02-30', '2026-13-01', '2026-00-10', '1899-12-31', '2101-01-01', '2026-1-1', '20261111', 'today', ''])
      expect(() => getAlmanacSummaryForDate(bad), bad).toThrow(RangeError);
  });
});

describe('GET /api/almanac', () => {
  it('returns JSON by default, cached only until the next boundary', async () => {
    const response = get();
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(response.headers.get('cache-control')).toBe('public, max-age=0, s-maxage=300');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(await response.json()).toEqual(getAlmanacSummary(AFTERNOON));

    expect(get('', Date.parse('2026-11-11T15:59:30Z')).headers.get('cache-control')).toBe('public, max-age=0, s-maxage=30');
    expect(get('', Date.parse('2026-11-11T14:59:58Z')).headers.get('cache-control')).toBe('public, max-age=0, s-maxage=2');
    expect(get('', Date.parse('2026-11-11T16:00:00Z')).headers.get('cache-control')).toBe('public, max-age=0, s-maxage=300');
  });

  it('returns plain text and brief formats', async () => {
    const text = get('?format=text');
    expect(text.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    expect(await text.text()).toBe(getAlmanacSummary(AFTERNOON).text);
    const brief = await get('?format=brief').text();
    expect(brief).toBe(getAlmanacSummary(AFTERNOON).brief);
    expect(brief).not.toContain('\n');
  });

  it('serves an explicit date regardless of the current time', async () => {
    const response = get('?date=2026-06-21&format=json');
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('public, max-age=0, s-maxage=3600');
    expect(await response.json()).toEqual(getAlmanacSummaryForDate('2026-06-21'));
    expect(await get('?date=2026-06-21&format=text', Date.parse('2030-01-01T00:00:00Z')).text()).toBe(getAlmanacSummaryForDate('2026-06-21').text);
  });

  it('rejects bad input without echoing it', async () => {
    const badDate = get('?date=%3Cscript%3E');
    expect(badDate.status).toBe(400);
    expect(badDate.headers.get('cache-control')).toBe('no-store');
    const body = await badDate.text();
    expect(JSON.parse(body).error.code).toBe('invalid_date');
    expect(body).not.toContain('script');

    const textError = get('?date=2026-02-30&format=text');
    expect(textError.status).toBe(400);
    expect(textError.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    expect(await textError.text()).toContain('YYYY-MM-DD');
    expect(get('?date=').status).toBe(400);

    const badFormat = get('?format=xml');
    expect(badFormat.status).toBe(400);
    expect((await badFormat.json()).error.code).toBe('invalid_format');
  });

  it('allows only GET and HEAD', async () => {
    const head = get('?format=text', AFTERNOON, 'HEAD');
    expect(head.status).toBe(200);
    expect(head.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    expect(await head.text()).toBe('');
    for (const method of ['POST', 'PUT', 'DELETE', 'PATCH']) {
      const response = get('', AFTERNOON, method);
      expect(response.status, method).toBe(405);
      expect(response.headers.get('allow')).toBe('GET, HEAD');
      expect(response.headers.get('cache-control')).toBe('no-store');
    }
  });

  it('leaves the shared calendar language untouched', () => {
    I18n.setLanguage('en');
    expect(get('?format=text').status).toBe(200);
    expect(I18n.getLanguage()).toBe('en');
  });

  it('is exposed as an edge function that answers for the current day', async () => {
    expect(config).toEqual({ runtime: 'edge' });
    const response = handler(new Request(`${ENDPOINT}?format=json`));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.date).toBe(getChineseAlmanac(Date.now()).dateKey);
    expect(body.live).toBe(true);
  });
});
