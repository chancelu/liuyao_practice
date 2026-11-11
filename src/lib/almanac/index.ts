import { I18n, Solar } from 'lunar-javascript';
import type { LunarDate, LunarHour, SolarTerm } from 'lunar-javascript';
import type { AlmanacDirections, AlmanacHour, AlmanacInstant, AlmanacSolarTerm, ChineseAlmanac, ShanghaiClock } from './types.js';
export type * from './types.js';

const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai', calendar: 'gregory', numberingSystem: 'latn',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});
const pad = (n: number) => String(n).padStart(2, '0');

export function getShanghaiClock(now: AlmanacInstant = new Date()): ShanghaiClock {
  const date = now instanceof Date ? now : new Date(now);
  if (!Number.isFinite(date.getTime())) throw new RangeError('Invalid calendar time');
  const parts = formatter.formatToParts(date);
  const get = (key: Intl.DateTimeFormatPartTypes) => Number(parts.find(part => part.type === key)?.value);
  const year = get('year'), month = get('month'), day = get('day');
  if (year < 1900 || year > 2100) throw new RangeError('Calendar supports 1900–2100');
  return { year, month, day, hour: get('hour'), minute: get('minute'), second: get('second'), dateKey: `${year}-${pad(month)}-${pad(day)}` };
}

export function getShanghaiDateKey(now: AlmanacInstant = new Date()): string { return getShanghaiClock(now).dateKey; }

export function getNextShanghaiMidnight(now: AlmanacInstant = new Date()): Date {
  const { year, month, day } = getShanghaiClock(now);
  return new Date(Date.UTC(year, month - 1, day + 1) - 8 * 60 * 60 * 1000);
}

function termData(term: SolarTerm | null): AlmanacSolarTerm | null {
  if (!term) return null;
  const solar = term.getSolar(), dateKey = solar.toYmd(), time = solar.toYmdHms().split(' ')[1];
  return { name: term.getName(), dateKey, time, at: `${dateKey}T${time}+08:00` };
}

function dayDirections(lunar: LunarDate): AlmanacDirections {
  return {
    wealth: { gua: lunar.getDayPositionCai(), direction: lunar.getDayPositionCaiDesc() },
    joy: { gua: lunar.getDayPositionXi(), direction: lunar.getDayPositionXiDesc() },
    fortune: { gua: lunar.getDayPositionFu(2), direction: lunar.getDayPositionFuDesc(2) },
    yangNoble: { gua: lunar.getDayPositionYangGui(), direction: lunar.getDayPositionYangGuiDesc() },
    yinNoble: { gua: lunar.getDayPositionYinGui(), direction: lunar.getDayPositionYinGuiDesc() },
  };
}

function hourData(hour: LunarHour, index: number): AlmanacHour {
  const start = hour.getMinHm(), end = hour.getMaxHm();
  const minutes = (value: string) => { const [h, m] = value.split(':').map(Number); return h * 60 + m; };
  return {
    id: index === 0 ? 'early-zi' : index === 12 ? 'late-zi' : `hour-${index}`,
    label: index === 0 ? '早子时' : index === 12 ? '晚子时' : `${hour.getZhi()}时`,
    branch: hour.getZhi(), start, end, startMinute: minutes(start), endMinute: minutes(end),
    ganZhi: hour.getGanZhi(), zodiac: hour.getShengXiao(), nayin: hour.getNaYin(),
    duty: { name: hour.getTianShen(), type: hour.getTianShenType(), luck: hour.getTianShenLuck() },
    clash: { animal: hour.getChongShengXiao(), ganZhi: hour.getChongGan() + hour.getChong(), description: hour.getChongDesc(), sha: hour.getSha() },
    yi: [...hour.getYi()], ji: [...hour.getJi()],
    directions: {
      wealth: { gua: hour.getPositionCai(), direction: hour.getPositionCaiDesc() },
      joy: { gua: hour.getPositionXi(), direction: hour.getPositionXiDesc() },
      fortune: { gua: hour.getPositionFu(2), direction: hour.getPositionFuDesc(2) },
      yangNoble: { gua: hour.getPositionYangGui(), direction: hour.getPositionYangGuiDesc() },
      yinNoble: { gua: hour.getPositionYinGui(), direction: hour.getPositionYinGuiDesc() },
    },
  };
}

/** All I18n access is synchronous; no live library objects escape this boundary. */
export function getChineseAlmanac(now: AlmanacInstant = new Date()): ChineseAlmanac {
  const clock = getShanghaiClock(now);
  const previousLanguage = I18n.getLanguage();
  try {
    I18n.setLanguage('chs');
    const solar = Solar.fromYmd(clock.year, clock.month, clock.day);
    const lunar = solar.getLunar();
    const current = Solar.fromYmdHms(clock.year, clock.month, clock.day, clock.hour, clock.minute, clock.second).getLunar();
    const monthText = lunar.getMonthInChinese(), dayText = lunar.getDayInChinese();
    return {
      dateKey: clock.dateKey, timeZone: 'Asia/Shanghai',
      solar: { year: clock.year, month: clock.month, day: clock.day, weekday: solar.getWeek(), weekdayText: `星期${'日一二三四五六'[solar.getWeek()]}`, label: `${clock.year}年${clock.month}月${clock.day}日` },
      lunar: { year: lunar.getYear(), month: lunar.getMonth(), day: lunar.getDay(), isLeapMonth: lunar.getMonth() < 0, yearText: lunar.getYearInChinese(), monthText, dayText, label: `${monthText}月${dayText}`, zodiac: lunar.getYearShengXiao(), season: lunar.getSeason(), moonPhase: lunar.getYueXiang() },
      ganzhi: { year: lunar.getYearInGanZhi(), month: lunar.getMonthInGanZhi(), day: lunar.getDayInGanZhi() },
      nayin: { year: lunar.getYearNaYin(), month: lunar.getMonthNaYin(), day: lunar.getDayNaYin() },
      yi: [...lunar.getDayYi(1)], ji: [...lunar.getDayJi(1)],
      festivals: { solar: [...solar.getFestivals()], lunar: [...lunar.getFestivals()], other: [...solar.getOtherFestivals(), ...lunar.getOtherFestivals()] },
      solarTerms: { today: lunar.getJieQi(), previous: termData(current.getPrevJieQi(false)), next: termData(current.getNextJieQi(false)) },
      clash: { animal: lunar.getDayChongShengXiao(), ganZhi: lunar.getDayChongGan() + lunar.getDayChong(), description: lunar.getDayChongDesc(), sha: lunar.getDaySha() },
      officer: lunar.getZhiXing(),
      mansion: { name: lunar.getXiu(), element: lunar.getZheng(), animal: lunar.getAnimal(), palace: lunar.getGong(), guardian: lunar.getShou(), luck: lunar.getXiuLuck(), verse: lunar.getXiuSong() },
      duty: { name: lunar.getDayTianShen(), type: lunar.getDayTianShenType(), luck: lunar.getDayTianShenLuck() },
      auspiciousGods: [...lunar.getDayJiShen()], inauspiciousGods: [...lunar.getDayXiongSha()],
      pengzu: { gan: lunar.getPengZuGan(), zhi: lunar.getPengZuZhi() },
      fetalGod: { day: lunar.getDayPositionTai(), month: lunar.getMonthPositionTai() },
      directions: dayDirections(lunar), hours: lunar.getTimes().map(hourData),
      meta: {
        source: 'lunar-javascript 1.7.7',
        convention: '日宜忌采用历表第一派，月干支按交节日期；年干支、生肖按农历新年；日盘按民用午夜切日，时辰按晚子换日；福神采用第二派。不同历书可能有异。',
        nextRefreshAt: getNextShanghaiMidnight(now).toISOString(),
      },
    };
  } finally { I18n.setLanguage(previousLanguage); }
}
