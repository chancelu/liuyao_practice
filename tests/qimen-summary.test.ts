import { describe, expect, it } from 'vitest';
import handler, { config } from '../api/qimen';
import { paipanQimen } from '../src/lib/qimen/engine';
import { solarCorrection } from '../src/lib/geo/solarTime';
import { getQimenSummary, getQimenSummaryForTime, handleQimenSummaryRequest } from '../src/lib/qimen/summary';

const ENDPOINT = 'https://example.test/api/qimen';
// 2026-11-11 17:45 Beijing time (酉时). The summary module rebuilds Beijing wall-clock fields as a
// local Date before排盘, so both the module and these tests hold regardless of the machine time zone.
const AFTERNOON = Date.parse('2026-11-11T09:45:00Z');
const get = (query = '', now = AFTERNOON, method = 'GET') => handleQimenSummaryRequest(new Request(`${ENDPOINT}${query}`, { method }), now);
const BEIJING_LNG = 116.41;

describe('qimen chart summary', () => {
  it('matches the page engine for the same instant', () => {
    const chart = paipanQimen(new Date(2026, 10, 11, 17, 45));
    const summary = getQimenSummary(AFTERNOON);
    expect(summary).toMatchObject({
      clock: '2026-11-11 17:45', timeZone: 'Asia/Shanghai', live: true,
      jieqi: chart.jieqi, dun: chart.dun, yuan: chart.yuan, ju: chart.ju,
      juLabel: `${chart.dun}遁${chart.ju}局`,
      xun: chart.xun, xunYi: chart.xunYi,
      ganzhi: { year: chart.ganzhi.year, month: chart.ganzhi.month, day: chart.ganzhi.day, hour: chart.ganzhi.hour },
      zhifu: { star: chart.zhifuStar, gate: chart.zhifuGate, palace: chart.zhifuDstPalace },
      hour: { branch: '酉', start: '17:00', end: '19:00' },
      trueSolar: { applied: false, longitude: null, offsetMinutes: null, clock: '2026-11-11 17:45' },
      url: 'https://www.yarrow.life/pro#qimen',
    });
    expect(summary.palaces).toHaveLength(9);
    for (let num = 1; num <= 9; num++) {
      const palace = chart.palaces[num - 1];
      expect(summary.palaces[num - 1]).toMatchObject({
        num, star: palace.star, gate: palace.gate, god: palace.god,
        tianGan: palace.tianGan, diGan: palace.diGan, kong: palace.kong, horse: palace.horse, flags: palace.flags,
      });
    }
    expect(JSON.parse(JSON.stringify(summary))).toEqual(summary);
  });

  it('holds one chart for the whole two-hour segment and changes at the boundary', () => {
    const key = (ms: number) => JSON.stringify(getQimenSummary(ms).palaces);
    const start = key(Date.parse('2026-11-11T09:00:00Z')); // 17:00
    expect(key(Date.parse('2026-11-11T10:59:00Z'))).toBe(start); // 18:59
    expect(key(Date.parse('2026-11-11T11:00:00Z'))).not.toBe(start); // 19:00 戌时

    // Validity ends at the next odd hour, 子时 included (23:00 starts a new segment).
    expect(getQimenSummary(AFTERNOON).validUntil).toBe('2026-11-11T11:00:00.000Z');
    expect(getQimenSummary(Date.parse('2026-11-11T09:00:00Z')).validUntil).toBe('2026-11-11T11:00:00.000Z');
    expect(getQimenSummary(Date.parse('2026-11-11T14:30:00Z')).hour).toEqual({ branch: '亥', start: '21:00', end: '23:00' });
    expect(getQimenSummary(Date.parse('2026-11-11T15:30:00Z')).hour).toEqual({ branch: '子', start: '23:00', end: '01:00' });
    expect(getQimenSummary(Date.parse('2026-11-11T15:30:00Z')).validUntil).toBe('2026-11-11T17:00:00.000Z');
  });

  it('applies true solar time and reports the offset', () => {
    const beijing = new Date(2026, 10, 11, 17, 45);
    const expected = solarCorrection(beijing, BEIJING_LNG);
    const summary = getQimenSummary(AFTERNOON, { longitude: BEIJING_LNG });
    expect(summary.trueSolar.applied).toBe(true);
    expect(summary.trueSolar.longitude).toBe(BEIJING_LNG);
    expect(summary.trueSolar.offsetMinutes).toBeCloseTo(expected.offsetMin, 1);
    // Mid-November: longitude −14.4 min and equation of time +15.6 min nearly cancel, so Beijing lands at +1.2 min.
    expect(summary.trueSolar.offsetMinutes).toBeCloseTo(1.2, 1);
    expect(summary.trueSolar.clock).toBe('2026-11-11 17:46');
    expect(summary.clock).toBe('2026-11-11 17:45');
    expect(summary.text).toContain('真太阳时：经度116.41°');

    // Same instant at Urumqi longitude is 2 hours earlier in solar terms, landing in 申时 rather than 酉时.
    expect(getQimenSummary(AFTERNOON).hour.branch).toBe('酉');
    const west = getQimenSummary(AFTERNOON, { longitude: 87.6 });
    expect(west.trueSolar.clock).toBe('2026-11-11 15:50');
    expect(west.hour.branch).toBe('申');
    expect(west.clock).toBe('2026-11-11 17:45');
  });

  it('renders the 3x3 board and a one-line brief', () => {
    const summary = getQimenSummary(AFTERNOON);
    const lines = summary.text.split('\n');
    expect(lines[0]).toBe('2026-11-11 17:45 酉时');
    expect(lines[2]).toBe(`定局：${summary.jieqi}·${summary.yuan} ${summary.juLabel}`);
    const board = lines.filter(line => line.includes(' ｜ '));
    expect(board).toHaveLength(3);
    expect(board[0].startsWith('巽4 ')).toBe(true);
    expect(board[1]).toContain('中5 ');
    expect(board[2].startsWith('艮8 ')).toBe(true);
    expect(summary.text.endsWith('仅供学习研究参考')).toBe(true);
    expect(summary.brief).toBe(`${summary.juLabel}｜${summary.ganzhi.hour}时｜值符${summary.zhifu.star} 值使${summary.zhifu.gate}｜${summary.palaces[summary.zhifu.palace - 1].gua}${summary.zhifu.palace}宫`);
    expect(summary.brief.split('\n')).toHaveLength(1);
  });

  it('casts an explicit Beijing wall clock without live fields', () => {
    const summary = getQimenSummaryForTime('2026-06-21', '12:00');
    expect(summary.live).toBe(false);
    expect(summary.validUntil).toBeNull();
    expect(summary.clock).toBe('2026-06-21 12:00');
    expect(summary.hour.branch).toBe('午');
    expect(summary.dun).toBe('阴');
    for (const bad of [['2026-13-01', '12:00'], ['2026-02-30', '12:00'], ['1899-01-01', '12:00'], ['2026-06-21', '24:00'], ['2026-6-1', '12:00'], ['2026-06-21', '9:00']]) {
      expect(() => getQimenSummaryForTime(bad[0], bad[1])).toThrow(RangeError);
    }
  });

  it('serves json, text and brief with segment-bounded caching', async () => {
    const json = get();
    expect(json.status).toBe(200);
    expect(json.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(json.headers.get('x-content-type-options')).toBe('nosniff');
    // 17:45 → 75 minutes left in 酉时, capped at the 300 s ceiling.
    expect(json.headers.get('cache-control')).toBe('public, max-age=0, s-maxage=300');
    expect((await json.json()).juLabel).toBe(getQimenSummary(AFTERNOON).juLabel);

    const near = get('', Date.parse('2026-11-11T10:57:30Z')); // 18:57:30, 150 s left
    expect(near.headers.get('cache-control')).toBe('public, max-age=0, s-maxage=150');

    const text = get('?format=text');
    expect(text.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    expect(await text.text()).toBe(getQimenSummary(AFTERNOON).text);
    expect(await get('?format=brief').text()).toBe(getQimenSummary(AFTERNOON).brief);

    const dated = get('?date=2026-06-21&time=12:00');
    expect(dated.headers.get('cache-control')).toBe('public, max-age=0, s-maxage=3600');
    expect((await dated.json()).clock).toBe('2026-06-21 12:00');
  });

  it('rejects bad input without echoing it', async () => {
    for (const [query, code] of [['?format=xml', 'invalid_format'], ['?lng=abc', 'invalid_lng'], ['?lng=200', 'invalid_lng'], ['?date=2026-13-01', 'invalid_time'], ['?time=12:00', 'invalid_time']]) {
      const response = get(query);
      expect(response.status).toBe(400);
      expect(response.headers.get('cache-control')).toBe('no-store');
      const body = await response.text();
      expect(JSON.parse(body).error.code).toBe(code);
      expect(body).not.toContain('<script');
      expect(body).not.toContain('xml');
      expect(body).not.toContain('200');
    }

    const head = get('', AFTERNOON, 'HEAD');
    expect(head.status).toBe(200);
    expect(head.headers.get('content-type')).toBe('application/json; charset=utf-8');

    const post = get('', AFTERNOON, 'POST');
    expect(post.status).toBe(405);
    expect(post.headers.get('allow')).toBe('GET, HEAD');
  });

  it('casts a chart for every hour segment of the year', () => {
    // Regression: JU_SHU lacked 立春, so every chart from 立春 to 雨水 (about Feb 4–18) threw.
    const lichun = getQimenSummaryForTime('2026-02-10', '12:00');
    expect(lichun.jieqi).toBe('立春');
    expect(lichun.juLabel).toBe('阳遁8局');
    expect(lichun.yuan).toBe('上元');

    const terms = new Set<string>();
    let cast = 0;
    for (let day = 0; day < 366; day++) {
      const date = new Date(2026, 0, 1 + day);
      if (date.getFullYear() !== 2026) continue;
      const key = `2026-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      for (const hour of ['00', '05', '11', '17', '23']) {
        const summary = getQimenSummaryForTime(key, `${hour}:30`);
        terms.add(summary.jieqi);
        expect(summary.ju).toBeGreaterThanOrEqual(1);
        expect(summary.ju).toBeLessThanOrEqual(9);
        expect(summary.palaces).toHaveLength(9);
        cast += 1;
      }
    }
    expect(cast).toBe(365 * 5);
    expect(terms.size).toBe(24);
  });

  it('is wired up as an edge function', async () => {
    expect(config).toEqual({ runtime: 'edge' });
    const response = handler(new Request(`${ENDPOINT}?format=brief`));
    expect(response.status).toBe(200);
    expect(await response.text()).toContain('值符');
  });
});
