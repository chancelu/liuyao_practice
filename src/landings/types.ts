// 落地页内容模型：生成器（scripts/landings）与应用内「关于专业版」面板共用同一份数据。
import type { Lang } from '../lib/i18n/lang';
import type { LandingSlug } from './paths';

export interface LandingItem {
  /** 条目名（可选）；有 slug 时渲染为指向对应落地页的链接 */
  term?: string;
  text: string;
  /** 指向另一张落地页（同语言版本） */
  slug?: LandingSlug;
  /** 外部或站内固定链接（给出时优先于 slug） */
  href?: string;
}

export interface LandingSection {
  id: string;
  heading: string;
  paragraphs?: string[];
  items?: LandingItem[];
  /** 条目按有序步骤渲染 */
  ordered?: boolean;
}

export interface LandingQuote {
  /** 出处（书名 / 卷课），与站内知识库一致 */
  source: string;
  /** 典籍原文：任何语言版本都保留中文原文，不做机器翻译 */
  text: string;
  /** 解读：中文页为白话解读，英文页为英文释义 */
  gloss: string;
}

export interface LandingFaq {
  q: string;
  a: string;
}

export interface LandingContent {
  eyebrow: string;
  h1: string;
  lede: string;
  /** 进入交互模块的按钮文案 */
  cta: string;
  ctaNote: string;
  sections: LandingSection[];
  quote?: LandingQuote;
  faqHeading: string;
  faq: LandingFaq[];
  disclaimer: string;
}

export interface LandingPage {
  slug: LandingSlug;
  seo: { title: string; description: string };
  /** 结构化数据里的应用名 */
  appName: string;
  /** 结构化数据 featureList（短句） */
  features: string[];
  content: LandingContent;
}

/** 单一语言的全部落地页（content-zh.ts / content-en.ts 各导出一份） */
export type LandingPagesByLang = Record<LandingSlug, LandingPage>;

/** 两种语言合表 */
export type LandingPages = Record<LandingSlug, Record<Lang, LandingPage>>;
