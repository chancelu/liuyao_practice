// 落地页文案总表：中文为默认语言，英文为可选版本。
import type { Lang } from '../lib/i18n/lang';
import { LANDING_SLUGS, type LandingSlug } from './paths';
import type { LandingPage, LandingPages } from './types';
import { LANDING_PAGES_ZH } from './content-zh';
import { LANDING_PAGES_EN } from './content-en';

export const LANDING_PAGES: LandingPages = LANDING_SLUGS.reduce((acc, slug) => {
  acc[slug] = { zh: LANDING_PAGES_ZH[slug], en: LANDING_PAGES_EN[slug] };
  return acc;
}, {} as LandingPages);

export function landingPage(slug: LandingSlug, lang: Lang): LandingPage {
  return LANDING_PAGES[slug][lang];
}

/** 导航里的短标签 */
export const LANDING_NAV_LABEL: Record<LandingSlug, Record<Lang, string>> = {
  overview: { zh: '总览', en: 'Overview' },
  liuyao: { zh: '六爻', en: 'Liuyao' },
  bazi: { zh: '八字', en: 'BaZi' },
  qimen: { zh: '奇门遁甲', en: 'Qi Men' },
  meihua: { zh: '梅花易数', en: 'Mei Hua' },
  almanac: { zh: '每日黄历', en: 'Almanac' },
};


export { LANDING_SLUGS };
export type { LandingSlug };
