export type AlmanacInstant = Date | number;

export interface ShanghaiClock {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  dateKey: string;
}

export interface AlmanacDirection {
  gua: string;
  direction: string;
}

export interface AlmanacDirections {
  wealth: AlmanacDirection;
  joy: AlmanacDirection;
  fortune: AlmanacDirection;
  yangNoble: AlmanacDirection;
  yinNoble: AlmanacDirection;
}

export interface AlmanacDuty {
  name: string;
  type: string;
  luck: string;
}

export interface AlmanacClash {
  animal: string;
  ganZhi: string;
  description: string;
  sha: string;
}

export interface AlmanacSolarTerm {
  name: string;
  dateKey: string;
  /** Shanghai wall-clock time, HH:mm:ss. */
  time: string;
  /** ISO 8601 with an explicit +08:00 offset. */
  at: string;
}

export interface AlmanacHour {
  id: string;
  /** Early and late zi are deliberately separate civil-day segments. */
  label: string;
  branch: string;
  start: string;
  end: string;
  startMinute: number;
  /** Inclusive last minute, so late zi ends at 1439. */
  endMinute: number;
  ganZhi: string;
  zodiac: string;
  nayin: string;
  duty: AlmanacDuty;
  clash: AlmanacClash;
  yi: string[];
  ji: string[];
  directions: AlmanacDirections;
}

export interface ChineseAlmanac {
  dateKey: string;
  timeZone: 'Asia/Shanghai';
  solar: {
    year: number;
    month: number;
    day: number;
    weekday: number;
    weekdayText: string;
    label: string;
  };
  lunar: {
    year: number;
    month: number;
    day: number;
    isLeapMonth: boolean;
    yearText: string;
    monthText: string;
    dayText: string;
    label: string;
    zodiac: string;
    season: string;
    moonPhase: string;
  };
  ganzhi: { year: string; month: string; day: string };
  nayin: { year: string; month: string; day: string };
  yi: string[];
  ji: string[];
  festivals: { solar: string[]; lunar: string[]; other: string[] };
  solarTerms: {
    today: string;
    previous: AlmanacSolarTerm | null;
    next: AlmanacSolarTerm | null;
  };
  clash: AlmanacClash;
  officer: string;
  mansion: {
    name: string;
    element: string;
    animal: string;
    palace: string;
    guardian: string;
    luck: string;
    verse: string;
  };
  duty: AlmanacDuty;
  auspiciousGods: string[];
  inauspiciousGods: string[];
  pengzu: { gan: string; zhi: string };
  fetalGod: { day: string; month: string };
  directions: AlmanacDirections;
  hours: AlmanacHour[];
  meta: {
    source: string;
    convention: string;
    /** Next Shanghai civil midnight as an absolute ISO timestamp. */
    nextRefreshAt: string;
  };
}
