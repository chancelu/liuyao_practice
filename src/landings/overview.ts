// 应用外壳只需要的两块：总览落地页文案（「关于专业版」面板）与两种语言的文档标题。
// 单独成模块，避免把五个模块的落地页文案打进应用包。
import type { Lang } from '../lib/i18n/lang';
import type { LandingPage } from './types';
import { overviewZh } from './overview-zh';
import { overviewEn } from './overview-en';

export const OVERVIEW_PAGE: Record<Lang, LandingPage> = { zh: overviewZh, en: overviewEn };

/** 应用外壳（/pro/）在两种语言下的文档标题：与总览落地页 <title> 一致（tests/landings.test.ts 校验） */
export const APP_TITLES: Record<Lang, string> = {
  zh: overviewZh.seo.title,
  en: overviewEn.seo.title,
};
