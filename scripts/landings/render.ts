// 落地页渲染：把 src/landings 的文案渲染成「不跑 JS 也能读」的静态 HTML。
// 两种产物：独立落地页（/pro/<slug>、/pro/en/<slug>）与嵌进应用外壳 /pro/ 的总览块。
import { HTML_LANG, OG_LOCALE, type Lang } from '../../src/lib/i18n/lang';
import { STRINGS } from '../../src/lib/i18n/strings';
import { LANDING_NAV_LABEL, landingPage } from '../../src/landings/content';
import {
  LANDING_SLUGS,
  MODULE_SLUGS,
  OG_IMAGE,
  PRO_BASE,
  SITE_NAME,
  SITE_ORIGIN,
  appHref,
  landingPath,
  landingUrl,
  type LandingSlug,
} from '../../src/landings/paths';
import type { LandingItem, LandingPage } from '../../src/landings/types';
import { escapeHtml, jsonLd } from './text';
import { LIUYAO_STEP_KNOWLEDGE } from '../../src/lib/liuyao/knowledge';

interface ChromeText {
  skip: string;
  navAria: string;
  langSwitch: string;
  openApp: string;
  footerNote: string;
  mainSite: string;
  noJs: string;
  quoteLabel: string;
  faqAria: string;
  modulesHeading: string;
}

const CHROME: Record<Lang, ChromeText> = {
  zh: {
    skip: '跳到正文',
    navAria: '专业版模块',
    langSwitch: 'English',
    openApp: '打开专业版',
    footerNote: '专业版 Pro 是 Yarrow 下的独立研习工具；排盘与历法在浏览器本地计算。',
    mainSite: 'Yarrow 主站',
    noJs: '交互模块需要 JavaScript；当前浏览器未启用 JavaScript，以下是说明内容。',
    quoteLabel: '典籍原文',
    faqAria: '常见问题',
    modulesHeading: '其他模块',
  },
  en: {
    skip: 'Skip to content',
    navAria: 'Pro modules',
    langSwitch: '中文',
    openApp: 'Open Pro',
    footerNote: 'Yarrow Pro is a separate study tool under Yarrow; charting and calendar maths run locally in your browser.',
    mainSite: 'Yarrow home',
    noJs: 'The interactive modules need JavaScript; this browser has it disabled, so what follows is the explanatory copy.',
    quoteLabel: 'Classical source',
    faqAria: 'Frequently asked questions',
    modulesHeading: 'Other modules',
  },
};

const otherLang = (lang: Lang): Lang => (lang === 'zh' ? 'en' : 'zh');

/** 太极品牌徽记（与应用外壳同一图形，去掉动画） */
const BRAND_MARK = `<svg viewBox="0 0 36 36" width="30" height="30" aria-hidden="true" focusable="false"><circle cx="18" cy="18" r="16" fill="none" stroke="#c9a962" stroke-width="1.1"/><path d="M18 2 a16 16 0 0 1 0 32 a8 8 0 0 1 0-16 a8 8 0 0 0 0-16z" fill="#c9a962"/><circle cx="18" cy="10" r="2.3" fill="#0f0d09"/><circle cx="18" cy="26" r="2.3" fill="#c9a962"/></svg>`;

function itemHref(item: LandingItem, lang: Lang): string | null {
  if (item.href) return item.href;
  if (item.slug) return landingPath(item.slug, lang);
  return null;
}

function renderItems(items: LandingItem[], lang: Lang, ordered = false): string {
  const tag = ordered ? 'ol' : 'ul';
  const lis = items
    .map((item, index) => {
      const href = itemHref(item, lang);
      const term = item.term ? (href ? `<a class="pl-term" href="${escapeHtml(href)}">${escapeHtml(item.term)}</a>` : `<b class="pl-term">${escapeHtml(item.term)}</b>`) : '';
      const sep = term && item.text ? (ordered ? ' — ' : lang === 'zh' ? '：' : ': ') : '';
      const text = item.text ? `<span>${escapeHtml(item.text)}</span>` : '';
      const stepId = ordered ? `pl-step-${index + 1}` : '';
      let specimen = '';
      if (ordered && item.knowledgeStep) {
        const knowledge = LIUYAO_STEP_KNOWLEDGE[item.knowledgeStep];
        const classic = knowledge?.classics[0];
        if (classic) {
          const practice = item.practice ?? (lang === 'zh' ? knowledge.practice[0]?.text : item.text);
          specimen = [
            '<details class="pl-step-specimen">',
            `<summary>${escapeHtml(lang === 'zh' ? '查看典籍依据与固定示例' : 'View source and fixed teaching example')}</summary>`,
            '<div class="pl-specimen-grid">',
            `<div><b>${escapeHtml(lang === 'zh' ? '典籍区' : 'Classics')}</b><blockquote lang="zh-CN">「${escapeHtml(classic.quote)}」</blockquote><p>${escapeHtml(classic.source)}</p></div>`,
            `<div><b>${escapeHtml(lang === 'zh' ? '实务区' : 'Practice')}</b><p>${escapeHtml(practice ?? '')}</p>${item.example ? `<p><b>${escapeHtml(lang === 'zh' ? '固定示例' : 'Fixed example')}:</b> ${escapeHtml(item.example)}</p>` : ''}</div>`,
            '</div>',
            `<p>${escapeHtml(lang === 'zh' ? '教学示例仅用于复核规则，不是客户记录或预测证明。' : 'A teaching fixture verifies the rule only; it is not a customer record or evidence of a predicted outcome.')}</p>`,
            '</details>',
          ].join('\n');
        }
      }
      return `<li${stepId ? ` id="${stepId}"` : ''}>${term}${sep}${text}${specimen}</li>`;
    })
    .join('\n');
  return `<${tag} class="pl-list">\n${lis}\n</${tag}>`;
}

/** 正文主体：hero、各节、典籍引文、FAQ、免责 */
export function renderLandingMain(page: LandingPage, lang: Lang): string {
  const { content } = page;
  const chrome = CHROME[lang];
  const sections = content.sections
    .map((section) => {
      const paragraphs = (section.paragraphs ?? []).map((p) => `<p>${escapeHtml(p)}</p>`).join('\n');
      const items = section.items?.length ? renderItems(section.items, lang, section.ordered) : '';
      return `<section class="pl-section" id="pl-${escapeHtml(section.id)}">\n<h2>${escapeHtml(section.heading)}</h2>\n${paragraphs}${paragraphs && items ? '\n' : ''}${items}\n</section>`;
    })
    .join('\n');

  const quote = content.quote
    ? `<figure class="pl-quote">\n<blockquote lang="zh-CN">「${escapeHtml(content.quote.text)}」</blockquote>\n<figcaption>—— ${escapeHtml(content.quote.source)}<span class="pl-quote-label"> · ${escapeHtml(chrome.quoteLabel)}</span></figcaption>\n<p class="pl-gloss">${escapeHtml(content.quote.gloss)}</p>\n</figure>`
    : '';

  const faq = content.faq
    .map((item) => `<div class="pl-faq-item">\n<h3>${escapeHtml(item.q)}</h3>\n<p>${escapeHtml(item.a)}</p>\n</div>`)
    .join('\n');

  return [
    '<main class="pl-main" id="pl-main">',
    '<section class="pl-hero">',
    `<p class="pl-eyebrow">${escapeHtml(content.eyebrow)}</p>`,
    `<h1>${escapeHtml(content.h1)}</h1>`,
    `<p class="pl-lede">${escapeHtml(content.lede)}</p>`,
    `<p class="pl-cta-row"><a class="pl-btn" href="${escapeHtml(appHref(page.slug, lang))}">${escapeHtml(content.cta)}</a><span class="pl-cta-note">${escapeHtml(content.ctaNote)}</span></p>`,
    '</section>',
    sections,
    quote,
    `<section class="pl-section pl-faq" id="pl-faq" aria-label="${escapeHtml(chrome.faqAria)}">`,
    `<h2>${escapeHtml(content.faqHeading)}</h2>`,
    faq,
    '</section>',
    `<p class="pl-disclaimer">${escapeHtml(content.disclaimer)}</p>`,
    '</main>',
  ].join('\n');
}

/** 顶栏：品牌、模块导航、语言切换、进入应用 */
export function renderLandingHeader(page: LandingPage, lang: Lang): string {
  const chrome = CHROME[lang];
  const other = otherLang(lang);
  const nav = LANDING_SLUGS.map((slug) => {
    const current = slug === page.slug ? ' aria-current="page"' : '';
    return `<a href="${escapeHtml(landingPath(slug, lang))}"${current}>${escapeHtml(LANDING_NAV_LABEL[slug][lang])}</a>`;
  }).join('\n');
  return [
    '<header class="pl-header">',
    '<div class="pl-header-inner">',
    `<a class="pl-brand" href="${escapeHtml(landingPath('overview', lang))}">${BRAND_MARK}<span><strong>${escapeHtml(STRINGS[lang]['shell.title'])}</strong><small>${escapeHtml(STRINGS[lang]['shell.subtitle'])}</small></span></a>`,
    `<nav class="pl-nav" aria-label="${escapeHtml(chrome.navAria)}">`,
    nav,
    '</nav>',
    '<div class="pl-tools">',
    `<a class="pl-lang" href="${escapeHtml(landingPath(page.slug, other))}" lang="${HTML_LANG[other]}" hreflang="${HTML_LANG[other]}">${escapeHtml(chrome.langSwitch)}</a>`,
    `<a class="pl-cta-sm" href="${escapeHtml(appHref('overview', lang))}">${escapeHtml(chrome.openApp)}</a>`,
    '</div>',
    '</div>',
    '</header>',
  ].join('\n');
}

/** 页脚：其他模块、主站、说明 */
export function renderLandingFooter(page: LandingPage, lang: Lang): string {
  const chrome = CHROME[lang];
  const others = MODULE_SLUGS.filter((slug) => slug !== page.slug)
    .map((slug) => `<a href="${escapeHtml(landingPath(slug, lang))}">${escapeHtml(LANDING_NAV_LABEL[slug][lang])}</a>`)
    .join(' · ');
  const overview = page.slug === 'overview' ? '' : `<a href="${escapeHtml(landingPath('overview', lang))}">${escapeHtml(LANDING_NAV_LABEL.overview[lang])}</a> · `;
  return [
    '<footer class="pl-footer">',
    '<div class="pl-footer-inner">',
    `<p class="pl-footer-links">${escapeHtml(chrome.modulesHeading)}：${overview}${others}</p>`,
    `<p><a href="${SITE_ORIGIN}/">${escapeHtml(chrome.mainSite)}</a> · <a href="${escapeHtml(landingPath(page.slug, otherLang(lang)))}" lang="${HTML_LANG[otherLang(lang)]}" hreflang="${HTML_LANG[otherLang(lang)]}">${escapeHtml(chrome.langSwitch)}</a></p>`,
    `<p>${escapeHtml(chrome.footerNote)}</p>`,
    '</div>',
    '</footer>',
  ].join('\n');
}

/** <head> 里的 SEO 标签：title / description / canonical / hreflang / OG / Twitter / JSON-LD */
export function renderHeadTags(slug: LandingSlug, lang: Lang): string {
  const page = landingPage(slug, lang);
  const other = otherLang(lang);
  const canonical = landingUrl(slug, lang);
  const title = escapeHtml(page.seo.title);
  const description = escapeHtml(page.seo.description);
  const app = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: page.appName,
    url: canonical,
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    inLanguage: HTML_LANG[lang],
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description: page.seo.description,
    featureList: page.features,
  };
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    url: canonical,
    inLanguage: HTML_LANG[lang],
    mainEntity: page.content.faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };
  return [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<link rel="canonical" href="${canonical}" />`,
    `<link rel="alternate" hreflang="en" href="${landingUrl(slug, 'en')}" />`,
    `<link rel="alternate" hreflang="zh-CN" href="${landingUrl(slug, 'zh')}" />`,
    `<link rel="alternate" hreflang="x-default" href="${landingUrl(slug, 'zh')}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${canonical}" />`,
    `<meta property="og:image" content="${OG_IMAGE}" />`,
    `<meta property="og:locale" content="${OG_LOCALE[lang]}" />`,
    `<meta property="og:locale:alternate" content="${OG_LOCALE[other]}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    `<meta name="twitter:image" content="${OG_IMAGE}" />`,
    `<script type="application/ld+json">${jsonLd(app)}</script>`,
    `<script type="application/ld+json">${jsonLd(faq)}</script>`,
  ].join('\n');
}

/**
 * 落地页样式。scope 为空串时是独立页完整样式；传入容器选择器时全部规则限定在该容器内，
 * 这样嵌进应用外壳的那份样式不会影响应用本身。
 */
export function landingCss(scope = ''): string {
  const s = scope;
  const root = scope
    ? ''
    : ':root{color-scheme:dark}html{background:#0c0a07}' +
      'body{margin:0;min-height:100vh;color:#e8e1cd;font-family:"PingFang SC","Songti SC",serif;font-size:16px;line-height:1.8;-webkit-font-smoothing:antialiased;' +
      'background:radial-gradient(ellipse 75% 42% at 50% -12%,rgba(120,96,170,.16),transparent 70%),radial-gradient(ellipse 60% 42% at 88% 112%,rgba(201,169,98,.09),transparent 70%),linear-gradient(180deg,#0c0a07 0%,#100d09 52%,#0c0a07 100%);background-attachment:fixed}';
  return [
    root,
    `${s}.pl-root{color:#e8e1cd;font-family:"PingFang SC","Songti SC",serif;font-size:16px;line-height:1.8;-webkit-font-smoothing:antialiased}`,
    `${s}.pl-root a{color:#e3c98a}`,
    `${s}.pl-root a:focus-visible{outline:2px solid #edcc7b;outline-offset:2px;border-radius:4px}`,
    `${s}.pl-skip{position:absolute;left:-9999px;top:0;z-index:20;padding:8px 14px;background:#17140f;color:#ecdfc0}`,
    `${s}.pl-skip:focus{left:8px;top:8px}`,
    `${s}.pl-header{position:sticky;top:0;z-index:10;border-bottom:1px solid rgba(201,169,98,.15);background:rgba(15,13,9,.88);backdrop-filter:blur(10px)}`,
    `${s}.pl-header-inner{max-width:1120px;margin:0 auto;padding:14px 20px;display:flex;flex-wrap:wrap;align-items:center;gap:12px 22px}`,
    `${s}.pl-brand{display:flex;align-items:center;gap:12px;color:#ecdfc0;text-decoration:none}`,
    `${s}.pl-brand strong{display:block;font-size:18px;letter-spacing:.16em;font-family:"Songti SC","STSong","SimSun",serif}`,
    `${s}.pl-brand small{display:block;margin-top:2px;font-size:10px;letter-spacing:.38em;color:#8a7d5f;text-transform:uppercase;font-family:Georgia,serif}`,
    `${s}.pl-nav{display:flex;flex-wrap:wrap;gap:4px;margin-left:auto}`,
    `${s}.pl-nav a{padding:6px 13px;border-radius:999px;font-size:14px;color:#b0a78c;text-decoration:none;white-space:nowrap}`,
    `${s}.pl-nav a:hover{color:#ecdfc0}`,
    `${s}.pl-root .pl-nav a[aria-current="page"]{background:linear-gradient(to bottom,#e3c98a,#b08d48);color:#1a1408;font-weight:700}`,
    `${s}.pl-tools{display:flex;align-items:center;gap:10px}`,
    `${s}.pl-lang{padding:6px 13px;border-radius:999px;border:1px solid rgba(201,169,98,.32);font-size:13px;color:#c9a962;text-decoration:none;white-space:nowrap}`,
    `${s}.pl-lang:hover{background:rgba(201,169,98,.1)}`,
    `${s}.pl-root a.pl-cta-sm{padding:6px 15px;border-radius:999px;background:linear-gradient(to bottom,#e3c98a,#b08d48);font-size:13px;font-weight:700;color:#1a1408;text-decoration:none;white-space:nowrap}`,
    `${s}.pl-main{max-width:860px;margin:0 auto;padding:40px 20px 8px}`,
    `${s}.pl-eyebrow{margin:0 0 10px;font-size:11px;letter-spacing:.38em;color:#8a7d5f}`,
    `${s}.pl-root h1{margin:0 0 16px;font-size:clamp(26px,4.4vw,40px);line-height:1.3;letter-spacing:.03em;color:#ecdfc0;font-family:"Songti SC","STSong","SimSun",serif;text-shadow:0 0 28px rgba(201,169,98,.25)}`,
    `${s}.pl-lede{margin:0 0 22px;font-size:17px;color:#cfc6a9}`,
    `${s}.pl-cta-row{display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px;margin:0}`,
    `${s}.pl-root a.pl-btn{display:inline-block;padding:11px 26px;border-radius:999px;background:linear-gradient(to bottom,#e3c98a,#b08d48);color:#1a1408;font-weight:700;text-decoration:none;box-shadow:0 2px 16px rgba(201,169,98,.28)}`,
    `${s}.pl-btn:hover{filter:brightness(1.1)}`,
    `${s}.pl-cta-note{font-size:13px;color:#8a7d5f}`,
    `${s}.pl-nojs{margin:14px 0 0;font-size:13px;color:#8a7d5f}`,
    `${s}.pl-section{margin:34px 0 0;padding:22px 24px;border:1px solid rgba(201,169,98,.16);border-radius:14px;background:rgba(23,20,15,.68);box-shadow:inset 0 1px 0 rgba(243,226,184,.04),0 14px 36px rgba(0,0,0,.38)}`,
    `${s}.pl-root h2{margin:0 0 12px;font-size:20px;letter-spacing:.06em;color:#ecdfc0;font-family:"Songti SC","STSong","SimSun",serif}`,
    `${s}.pl-section p{margin:0 0 12px}`,
    `${s}.pl-section p:last-child{margin-bottom:0}`,
    `${s}.pl-list{margin:0;padding-left:1.4em}`,
    `${s}.pl-list li{margin:0 0 8px}`,
    `${s}.pl-list li:last-child{margin-bottom:0}`,
    `${s}.pl-step-specimen{margin:12px 0 4px;padding-top:10px;border-top:1px solid rgba(201,169,98,.14)}`,
    `${s}.pl-step-specimen summary{cursor:pointer;color:#c9a962;font-size:12px;line-height:1.7}`,
    `${s}.pl-specimen-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:12px}`,
    `${s}.pl-specimen-grid>div{padding:14px;border:1px solid rgba(201,169,98,.12);border-radius:8px;background:rgba(0,0,0,.12)}`,
    `${s}.pl-specimen-grid blockquote{margin:10px 0;font-family:"Songti SC","STSong","SimSun",serif;line-height:1.9;color:#d4c294}`,
    `${s}.pl-specimen-grid p{font-size:12px;line-height:1.8;color:#cfc6a9}`,
    `@media (max-width:640px){${s}.pl-specimen-grid{grid-template-columns:1fr}}`,
    `${s}.pl-term{color:#e3c98a;font-weight:700}`,
    `${s}.pl-quote{margin:34px 0 0;padding:20px 24px;border-left:2px solid rgba(201,169,98,.5);border-radius:0 12px 12px 0;background:rgba(32,26,18,.7)}`,
    `${s}.pl-quote blockquote{margin:0;font-size:19px;line-height:1.9;color:#d4c294;font-family:"Songti SC","STSong","SimSun",serif}`,
    `${s}.pl-quote figcaption{margin-top:8px;font-size:12px;color:#7d7663}`,
    `${s}.pl-gloss{margin:10px 0 0;font-size:14px;color:#a89f86}`,
    `${s}.pl-faq-item{margin-top:16px}`,
    `${s}.pl-faq-item:first-of-type{margin-top:0}`,
    `${s}.pl-root h3{margin:0 0 6px;font-size:16px;color:#e3c98a}`,
    `${s}.pl-faq-item p{margin:0;color:#cfc6a9}`,
    `${s}.pl-disclaimer{margin:30px 0 0;padding-top:14px;border-top:1px solid rgba(201,169,98,.15);font-size:12.5px;color:#8a7d5f}`,
    `${s}.pl-footer{margin-top:28px;padding:22px 20px 44px;border-top:1px solid rgba(201,169,98,.15);font-size:13px;color:#8a7d5f}`,
    `${s}.pl-footer-inner{max-width:860px;margin:0 auto}`,
    `${s}.pl-footer p{margin:0 0 8px}`,
    `@media (max-width:640px){${s}.pl-header-inner{padding:12px 16px}${s}.pl-nav{margin-left:0;order:3;width:100%}${s}.pl-main{padding:28px 16px 8px}${s}.pl-section{padding:18px 16px}}`,
  ].join('\n');
}

/** 独立落地页（完整 HTML 文档） */
export function renderLandingDocument(slug: LandingSlug, lang: Lang): string {
  const page = landingPage(slug, lang);
  const chrome = CHROME[lang];
  return [
    '<!doctype html>',
    `<html lang="${HTML_LANG[lang]}">`,
    '<head>',
    '<meta charset="UTF-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    '<meta name="theme-color" content="#0b0e1a" />',
    renderHeadTags(slug, lang),
    '<script defer src="/_vercel/insights/script.js"></script>',
    '<script defer src="/_vercel/speed-insights/script.js"></script>',
    `<style>${landingCss()}</style>`,
    '</head>',
    '<body>',
    `<a class="pl-skip" href="#pl-main">${escapeHtml(chrome.skip)}</a>`,
    '<div class="pl-root">',
    renderLandingHeader(page, lang),
    renderLandingMain(page, lang),
    renderLandingFooter(page, lang),
    '</div>',
    '</body>',
    '</html>',
    '',
  ].join('\n');
}

/** 嵌进应用外壳 /pro/ 的总览块（无 JS 时可见；有 JS 时由 .js 规则隐藏，应用挂载后移除） */
export function renderAppOverviewEmbed(lang: Lang = 'zh'): string {
  const page = landingPage('overview', lang);
  const chrome = CHROME[lang];
  // 外层只负责「有 JS 时隐藏 / 挂载后移除」；内层 .pl-root 与独立落地页结构一致，限定在 #pro-landing 下的样式才能全部命中
  return [
    '<div id="pro-landing">',
    '<div class="pl-root">',
    `<a class="pl-skip" href="#pl-main">${escapeHtml(chrome.skip)}</a>`,
    renderLandingHeader(page, lang),
    `<p class="pl-nojs" style="max-width:860px;margin:18px auto 0;padding:0 20px">${escapeHtml(chrome.noJs)}</p>`,
    renderLandingMain(page, lang),
    renderLandingFooter(page, lang),
    '</div>',
    '</div>',
  ].join('\n');
}

/** 供应用外壳注入的样式：总览块样式 + 有 JS 时隐藏总览块 */
export function appEmbedCss(): string {
  return `${landingCss('#pro-landing ')}\n.js #pro-landing{display:none}`;
}

/** sitemap：12 个可索引落地页地址 */
export function renderSitemap(): string {
  const entries: string[] = [];
  for (const slug of LANDING_SLUGS) {
    for (const lang of ['zh', 'en'] as const) {
      const alternates = (['zh', 'en'] as const)
        .map((l) => `<xhtml:link rel="alternate" hreflang="${HTML_LANG[l]}" href="${landingUrl(slug, l)}" />`)
        .join('');
      entries.push(
        `<url><loc>${landingUrl(slug, lang)}</loc>${alternates}<xhtml:link rel="alternate" hreflang="x-default" href="${landingUrl(slug, 'zh')}" /></url>`,
      );
    }
  }
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n');
}

/** 应用外壳 <head> 里要在脚本执行前加入的片段：先标记 js，再放样式 */
export function appHeadPreScript(): string {
  return '<script>document.documentElement.classList.add("js")</script>';
}

export { PRO_BASE };
