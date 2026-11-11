import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18n, Solar } from 'lunar-javascript';
import { getChineseAlmanac, getNextShanghaiMidnight, getShanghaiClock, getShanghaiDateKey } from '../src/lib/almanac';

const initial = I18n.getLanguage();
afterEach(() => { I18n.setLanguage(initial); vi.restoreAllMocks(); });

describe('Chinese daily almanac data', () => {
  it('uses Shanghai civil midnight, not browser or server local timezone', () => {
    expect(getShanghaiDateKey(new Date('2026-11-11T15:59:59Z'))).toBe('2026-11-11');
    expect(getShanghaiDateKey(new Date('2026-11-11T16:00:00Z'))).toBe('2026-11-12');
    expect(getNextShanghaiMidnight(new Date('2026-11-11T15:59:59Z')).toISOString()).toBe('2026-11-11T16:00:00.000Z');
    expect(getNextShanghaiMidnight(new Date('2026-12-31T16:00:00Z')).toISOString()).toBe('2027-01-01T16:00:00.000Z');
    expect(getShanghaiClock(new Date('2026-11-11T16:00:00Z')).hour).toBe(0);
  });
  it.each(['UTC', 'Asia/Shanghai', 'America/Los_Angeles'])('is independent of host TZ=%s', timezone => {
    const previous = process.env.TZ;
    try {
      process.env.TZ = timezone;
      const day = getChineseAlmanac(new Date('2026-11-11T16:05:00Z'));
      expect(day.dateKey).toBe('2026-11-12');
      expect(day.ganzhi.day).toBe('庚寅');
      expect(day.meta.nextRefreshAt).toBe('2026-11-12T16:00:00.000Z');
    } finally { if (previous === undefined) delete process.env.TZ; else process.env.TZ = previous; }
  });
  it('keeps every day Yi/Ji term and all traditional fields in Chinese', () => {
    const day = getChineseAlmanac(new Date('2026-11-11T07:30:00Z'));
    I18n.setLanguage('chs');
    const original = Solar.fromYmd(2026, 11, 11).getLunar();
    expect(day.ganzhi).toEqual({ year: '丙午', month: '己亥', day: '己丑' });
    expect(day.yi).toEqual(original.getDayYi(1)); expect(day.yi).toHaveLength(7);
    expect(day.ji).toEqual(original.getDayJi(1)); expect(day.ji).toHaveLength(12);
    expect(day.directions.fortune.direction).toBe('正北');
    expect(day.pengzu.gan).not.toBe(''); expect(day.auspiciousGods.length).toBeGreaterThan(0);
    const serial = JSON.stringify(day);
    expect(JSON.parse(serial)).toEqual(day);
    expect(serial).not.toMatch(/Favorable|Beginning of Winter|YiChou|Luck|Removal/);
  });
  it('creates fresh Chinese lunar objects and restores a previous English global state', () => {
    I18n.setLanguage('en');
    const day = getChineseAlmanac(new Date('2026-11-07T08:00:00Z'));
    expect(day.solarTerms.today).toBe('立冬');
    expect(day.solarTerms.next?.name).toBe('立冬');
    expect(day.solarTerms.next?.at).toBe('2026-11-07T17:52:05+08:00');
    expect(day.ganzhi.month).toBe('己亥');
    expect(I18n.getLanguage()).toBe('en');
    expect(day.yi).toEqual(getChineseAlmanac(new Date('2026-11-07T08:00:00Z')).yi);
    expect(I18n.getLanguage()).toBe('en');
  });
  it('restores library language even when calendar construction throws', () => {
    I18n.setLanguage('en');
    vi.spyOn(Solar, 'fromYmd').mockImplementation(() => { throw new Error('synthetic failure'); });
    expect(() => getChineseAlmanac(new Date('2026-11-11T08:00:00Z'))).toThrow('synthetic failure');
    expect(I18n.getLanguage()).toBe('en');
  });
  it('covers all 1440 minutes with twelve branches in thirteen nonoverlapping segments', () => {
    const day = getChineseAlmanac(new Date('2026-11-11T07:30:00Z'));
    expect(day.hours).toHaveLength(13);
    expect(new Set(day.hours.map(hour => hour.branch)).size).toBe(12);
    expect(day.hours[0].startMinute).toBe(0); expect(day.hours[12].endMinute).toBe(1439);
    expect(day.hours.reduce((sum, hour) => sum + hour.endMinute - hour.startMinute + 1, 0)).toBe(1440);
    for (let index = 1; index < 13; index++) expect(day.hours[index].startMinute).toBe(day.hours[index - 1].endMinute + 1);
    expect(day.hours[0].ganZhi).toBe('甲子'); expect(day.hours[12].ganZhi).toBe('丙子');
    expect(day.hours[0].yi).not.toEqual(day.hours[12].yi);
    expect(day.hours[0].duty).toEqual({ name: '天刑', type: '黑道', luck: '凶' });
    expect(day.hours[12].duty).toEqual({ name: '青龙', type: '黄道', luck: '吉' });
    const tomorrow = getChineseAlmanac(new Date('2026-11-11T16:00:00Z'));
    expect(day.hours[12].ganZhi).toBe(tomorrow.hours[0].ganZhi);
    expect(day.hours[12].yi).toEqual(tomorrow.hours[0].yi);
    expect(day.hours[12].ji).toEqual(tomorrow.hours[0].ji);
  });
  it('does not advance daily information at late zi, and preserves day content throughout the day', () => {
    const morning = getChineseAlmanac(new Date('2026-11-10T16:00:00Z'));
    const late = getChineseAlmanac(new Date('2026-11-11T15:59:59Z'));
    expect(late.dateKey).toBe('2026-11-11'); expect(late.ganzhi).toEqual(morning.ganzhi);
    expect(late.yi).toEqual(morning.yi); expect(late.hours).toEqual(morning.hours);
  });
  it('updates adjacent solar terms at the actual Beijing transition second', () => {
    const before = getChineseAlmanac(new Date('2026-11-07T09:52:04Z'));
    const after = getChineseAlmanac(new Date('2026-11-07T09:52:05Z'));
    expect(before.solarTerms.next?.name).toBe('立冬');
    expect(after.solarTerms.previous?.name).toBe('立冬');
    expect(after.solarTerms.next?.name).toBe('小雪');
    expect(before.yi).toEqual(after.yi); expect(before.ganzhi).toEqual(after.ganzhi);
  });
  it('distinguishes lunar new year from LiChun and handles leap month without invented fetal data', () => {
    expect(getChineseAlmanac(new Date('2026-02-04T04:00:00Z')).ganzhi.year).toBe('乙巳');
    const newYear = getChineseAlmanac(new Date('2026-02-17T04:00:00Z'));
    expect(newYear.ganzhi.year).toBe('丙午'); expect(newYear.festivals.lunar).toContain('春节');
    const leap = getChineseAlmanac(new Date('2025-07-25T04:00:00Z'));
    expect(leap.lunar.month).toBe(-6); expect(leap.lunar.monthText).toBe('闰六'); expect(leap.fetalGod.month).toBe('');
  });
  it('returns detached arrays, no mutable live library objects', () => {
    const now = new Date('2026-11-11T07:30:00Z'), day = getChineseAlmanac(now), expected = [...day.yi];
    day.yi.push('synthetic'); day.hours[0].yi.push('synthetic');
    expect(getChineseAlmanac(now).yi).toEqual(expected);
    expect(getChineseAlmanac(now).hours[0].yi).not.toContain('synthetic');
  });
  it('rejects invalid or out-of-range device time without changing global language', () => {
    I18n.setLanguage('en');
    for (const value of [new Date('invalid'), new Date('1800-01-01T00:00:00Z'), new Date('2200-01-01T00:00:00Z')]) expect(() => getChineseAlmanac(value)).toThrow(RangeError);
    expect(I18n.getLanguage()).toBe('en');
  });
});
