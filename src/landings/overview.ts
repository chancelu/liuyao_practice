// 应用外壳只需要的两块：总览落地页文案（「关于专业版」面板）与两种语言的文档标题。
// 单独成模块，避免把五个模块的落地页文案打进应用包。
import type { Lang } from '../lib/i18n/lang';
import type { LandingPage } from './types';
import { overviewZh } from './overview-zh';
import { overviewEn } from './overview-en';
export { APP_TITLES } from './titles';

export const OVERVIEW_PAGE: Record<Lang, LandingPage> = { zh: overviewZh, en: overviewEn };
