// 应用外壳（/pro/）在两种语言下的文档标题：单文件导出，避免 I18nProvider 把完整总览落地页文案打进入口包。
import type { Lang } from '../lib/i18n/lang';

export const APP_TITLES: Record<Lang, string> = {
  zh: '专业版 Pro · 六爻八字奇门梅花黄历研习工作流 | Yarrow',
  en: 'Yarrow Pro — Liuyao, BaZi, Qi Men, Mei Hua and Almanac',
};
