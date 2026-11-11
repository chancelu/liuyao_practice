/** Narrow, typed surface of lunar-javascript 1.7.7 used by the almanac. */
declare module 'lunar-javascript' {
  export interface SolarDate {
    getYear(): number;
    getMonth(): number;
    getDay(): number;
    getHour(): number;
    getMinute(): number;
    getSecond(): number;
    getWeek(): number;
    getWeekInChinese(): string;
    getFestivals(): string[];
    getOtherFestivals(): string[];
    getLunar(): LunarDate;
    toYmd(): string;
    toYmdHms(): string;
  }

  export interface SolarTerm {
    getName(): string;
    getSolar(): SolarDate;
  }

  export interface LunarHour {
    getZhi(): string;
    getGanZhi(): string;
    getShengXiao(): string;
    getNaYin(): string;
    getMinHm(): string;
    getMaxHm(): string;
    getTianShen(): string;
    getTianShenType(): string;
    getTianShenLuck(): string;
    getChongGan(): string;
    getChong(): string;
    getChongShengXiao(): string;
    getChongDesc(): string;
    getSha(): string;
    getYi(): string[];
    getJi(): string[];
    getPositionCai(): string;
    getPositionCaiDesc(): string;
    getPositionXi(): string;
    getPositionXiDesc(): string;
    getPositionFu(sect?: number): string;
    getPositionFuDesc(sect?: number): string;
    getPositionYangGui(): string;
    getPositionYangGuiDesc(): string;
    getPositionYinGui(): string;
    getPositionYinGuiDesc(): string;
  }

  export interface LunarDate {
    getYear(): number;
    getMonth(): number;
    getDay(): number;
    getYearInChinese(): string;
    getMonthInChinese(): string;
    getDayInChinese(): string;
    getYearShengXiao(): string;
    getSeason(): string;
    getYueXiang(): string;
    getYearInGanZhi(): string;
    getMonthInGanZhi(): string;
    getDayInGanZhi(): string;
    getYearNaYin(): string;
    getMonthNaYin(): string;
    getDayNaYin(): string;
    getDayYi(sect?: number): string[];
    getDayJi(sect?: number): string[];
    getFestivals(): string[];
    getOtherFestivals(): string[];
    getJieQi(): string;
    getPrevJieQi(wholeDay?: boolean): SolarTerm | null;
    getNextJieQi(wholeDay?: boolean): SolarTerm | null;
    getDayChongShengXiao(): string;
    getDayChongGan(): string;
    getDayChong(): string;
    getDayChongDesc(): string;
    getDaySha(): string;
    getZhiXing(): string;
    getXiu(): string;
    getZheng(): string;
    getAnimal(): string;
    getGong(): string;
    getShou(): string;
    getXiuLuck(): string;
    getXiuSong(): string;
    getDayTianShen(): string;
    getDayTianShenType(): string;
    getDayTianShenLuck(): string;
    getDayJiShen(): string[];
    getDayXiongSha(): string[];
    getPengZuGan(): string;
    getPengZuZhi(): string;
    getDayPositionTai(): string;
    getMonthPositionTai(): string;
    getDayPositionCai(): string;
    getDayPositionCaiDesc(): string;
    getDayPositionXi(): string;
    getDayPositionXiDesc(): string;
    getDayPositionFu(sect?: number): string;
    getDayPositionFuDesc(sect?: number): string;
    getDayPositionYangGui(): string;
    getDayPositionYangGuiDesc(): string;
    getDayPositionYinGui(): string;
    getDayPositionYinGuiDesc(): string;
    getTimes(): LunarHour[];
  }

  export const Solar: {
    fromYmd(year: number, month: number, day: number): SolarDate;
    fromYmdHms(
      year: number,
      month: number,
      day: number,
      hour: number,
      minute: number,
      second: number,
    ): SolarDate;
  };

  export const I18n: {
    getLanguage(): string;
    /** 1.7.7 provides chs and en; zh is NOT a supported language. */
    setLanguage(language: string): void;
  };
}
