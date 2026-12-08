// 落地页 URL 约定：中文在 /pro/<slug>（总览为 /pro/），英文在 /pro/en/<slug>（总览为 /pro/en）。
// 公开站点通过主站反代访问，canonical / hreflang 一律用主站绝对地址。
import type { Lang } from '../lib/i18n/lang';

export const SITE_ORIGIN = 'https://www.yarrow.life';
export const PRO_BASE = '/pro';
export const SITE_NAME = 'Yarrow';
/** 既有 OG 图（由主站 /pro/opengraph-image 路由提供） */
export const OG_IMAGE = `${SITE_ORIGIN}${PRO_BASE}/opengraph-image`;

export const LANDING_SLUGS = ['overview', 'liuyao', 'bazi', 'qimen', 'meihua', 'almanac'] as const;
export type LandingSlug = (typeof LANDING_SLUGS)[number];
export const MODULE_SLUGS = ['liuyao', 'bazi', 'qimen', 'meihua', 'almanac'] as const;
export type ModuleSlug = (typeof MODULE_SLUGS)[number];

/** 落地页站内路径（中文 /pro、/pro/<slug>；英文 /pro/en、/pro/en/<slug>；主站 Next.js 去尾斜杠） */
export function landingPath(slug: LandingSlug, lang: Lang): string {
  const tail = slug === 'overview' ? '' : `/${slug}`;
  return lang === 'en' ? `${PRO_BASE}/en${tail}` : `${PRO_BASE}${tail}`;
}

/** 落地页绝对地址（canonical / hreflang / og:url 用） */
export function landingUrl(slug: LandingSlug, lang: Lang): string {
  return `${SITE_ORIGIN}${landingPath(slug, lang)}`;
}

/** 交互模块入口：沿用既有 hash 路由；英文页带 ?lang=en，应用启动后写入本机并清掉该参数 */
export function appHref(slug: LandingSlug, lang: Lang): string {
  const hash = slug === 'overview' ? '' : `#${slug}`;
  return lang === 'en' ? `${PRO_BASE}/?lang=en${hash}` : `${PRO_BASE}/${hash}`;
}

/** 落地页在构建产物里的相对文件路径（相对 dist/） */
export function landingOutFile(slug: LandingSlug, lang: Lang): string {
  const dir = lang === 'en' ? 'en/' : '';
  return slug === 'overview' ? `${dir}index.html` : `${dir}${slug}/index.html`;
}
