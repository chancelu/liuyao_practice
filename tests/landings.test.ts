// 落地页生成器测试：SEO 标签、互链、字数、确定性、文件落位。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LANDING_PAGES, landingPage } from '../src/landings/content';
import {
  LANDING_SLUGS,
  MODULE_SLUGS,
  appHref,
  landingOutFile,
  landingPath,
  landingUrl,
  type LandingSlug,
} from '../src/landings/paths';
import { generateLandingPages } from '../scripts/landings/generate';
import {
  LANDING_END,
  LANDING_START,
  SEO_END,
  SEO_START,
  injectLandingIntoAppHtml,
  normalizeLandingUrl,
  replaceBetween,
} from '../scripts/landings/plugin';
import { renderAppOverviewEmbed, renderLandingDocument, renderSitemap } from '../scripts/landings/render';
import { countWords, extractMainText, titleLength } from '../scripts/landings/text';
import { HTML_LANG, type Lang } from '../src/lib/i18n/lang';

const LANGS: readonly Lang[] = ['zh', 'en'];
const COMBOS = LANDING_SLUGS.flatMap((slug) => LANGS.map((lang) => ({ slug, lang })));
const decode = (value: string): string =>
  value.replace(/&(amp|lt|gt|quot|#39);/g, (_, name: string) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[name] ?? '');
const attr = (html: string, name: string): string | null => {
  const match = html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`));
  return match ? decode(match[1]) : null;
};
const jsonLdBlocks = (html: string): unknown[] =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

describe('landing page URLs', () => {
  it('puts Chinese at /pro/<slug> and English at /pro/en/<slug>', () => {
    expect(landingPath('overview', 'zh')).toBe('/pro');
    expect(landingPath('overview', 'en')).toBe('/pro/en');
    expect(landingPath('qimen', 'zh')).toBe('/pro/qimen');
    expect(landingPath('qimen', 'en')).toBe('/pro/en/qimen');
    expect(landingUrl('meihua', 'zh')).toBe('https://www.yarrow.life/pro/meihua');
  });

  it('links into the interactive module through the existing hash routes', () => {
    expect(appHref('qimen', 'zh')).toBe('/pro/#qimen');
    expect(appHref('qimen', 'en')).toBe('/pro/?lang=en#qimen');
    expect(appHref('overview', 'zh')).toBe('/pro/');
    for (const slug of MODULE_SLUGS) expect(appHref(slug, 'zh')).toBe(`/pro/#${slug}`);
  });

  it('maps every URL to a real file under the build output', () => {
    expect(landingOutFile('overview', 'zh')).toBe('index.html');
    expect(landingOutFile('overview', 'en')).toBe('en/index.html');
    expect(landingOutFile('bazi', 'zh')).toBe('bazi/index.html');
    expect(landingOutFile('bazi', 'en')).toBe('en/bazi/index.html');
    const files = new Set(COMBOS.map(({ slug, lang }) => landingOutFile(slug, lang)));
    expect(files.size).toBe(12);
  });
});

describe.each(COMBOS)('landing page $slug ($lang)', ({ slug, lang }) => {
  const page = landingPage(slug, lang);
  const html = renderLandingDocument(slug, lang);
  const mainText = extractMainText(html);

  it('is a complete document in the right language', () => {
    expect(html.startsWith('<!doctype html>')).toBe(true);
    expect(html).toContain(`<html lang="${HTML_LANG[lang]}">`);
    expect(html).toContain('<meta charset="UTF-8" />');
    expect(html).toContain('<meta name="viewport" content="width=device-width, initial-scale=1.0" />');
    expect(html.trimEnd().endsWith('</html>')).toBe(true);
  });

  it('has a unique title of at most 60 characters and a description', () => {
    const title = decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
    expect(title).toBe(page.seo.title);
    expect(titleLength(title ?? '')).toBeLessThanOrEqual(60);
    const others = COMBOS.filter((c) => c.slug !== slug || c.lang !== lang).map((c) => landingPage(c.slug, c.lang).seo.title);
    expect(others).not.toContain(page.seo.title);
    const description = attr(html, 'description');
    expect(description).toBe(page.seo.description);
    expect((description ?? '').length).toBeGreaterThanOrEqual(50);
    expect((description ?? '').length).toBeLessThanOrEqual(200);
  });

  it('has a self-referencing canonical and reciprocal hreflang', () => {
    const canonicals = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map((m) => m[1]);
    expect(canonicals).toEqual([landingUrl(slug, lang)]);
    const alternates = Object.fromEntries(
      [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]),
    );
    expect(alternates).toEqual({
      en: landingUrl(slug, 'en'),
      'zh-CN': landingUrl(slug, 'zh'),
      'x-default': landingUrl(slug, 'zh'),
    });
    // 互链：另一语言版本的页面声明的是同一组地址
    const other = renderLandingDocument(slug, lang === 'zh' ? 'en' : 'zh');
    const otherAlternates = Object.fromEntries(
      [...other.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]),
    );
    expect(otherAlternates).toEqual(alternates);
  });

  it('has Open Graph and Twitter tags', () => {
    expect(attr(html, 'og:type')).toBe('website');
    expect(attr(html, 'og:site_name')).toBe('Yarrow');
    expect(attr(html, 'og:title')).toBe(page.seo.title);
    expect(attr(html, 'og:description')).toBe(page.seo.description);
    expect(attr(html, 'og:url')).toBe(landingUrl(slug, lang));
    expect(attr(html, 'og:image')).toBe('https://www.yarrow.life/pro/opengraph-image');
    expect(attr(html, 'og:locale')).toBe(lang === 'zh' ? 'zh_CN' : 'en_US');
    expect(attr(html, 'twitter:card')).toBe('summary_large_image');
    expect(attr(html, 'twitter:title')).toBe(page.seo.title);
    expect(attr(html, 'twitter:description')).toBe(page.seo.description);
  });

  it('has SoftwareApplication and FAQPage structured data matching the visible copy', () => {
    const blocks = jsonLdBlocks(html) as Record<string, unknown>[];
    const app = blocks.find((b) => b['@type'] === 'SoftwareApplication');
    const faq = blocks.find((b) => b['@type'] === 'FAQPage');
    expect(app).toMatchObject({
      '@context': 'https://schema.org',
      url: landingUrl(slug, lang),
      applicationCategory: 'LifestyleApplication',
      inLanguage: HTML_LANG[lang],
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    });
    expect(app?.name).toBe(page.appName);
    expect(faq).toMatchObject({ '@context': 'https://schema.org', url: landingUrl(slug, lang) });
    const questions = (faq?.mainEntity as { name: string; acceptedAnswer: { text: string } }[]) ?? [];
    expect(questions).toHaveLength(page.content.faq.length);
    for (const [index, question] of questions.entries()) {
      expect(question.name).toBe(page.content.faq[index].q);
      expect(question.acceptedAnswer.text).toBe(page.content.faq[index].a);
      // 页面可见文案里有同样的问答
      expect(mainText).toContain(page.content.faq[index].q);
      expect(mainText).toContain(page.content.faq[index].a);
    }
  });

  it('is indexable: no noindex and no robots meta', () => {
    expect(html.toLowerCase()).not.toContain('noindex');
    expect(html.toLowerCase()).not.toContain('x-robots-tag');
    expect(html).not.toMatch(/<meta name="robots"/i);
  });

  it('carries substantial explanatory copy with bounded worked specimens', () => {
    const count = countWords(mainText);
    expect(count.words).toBeGreaterThanOrEqual(400);
    // Liuyao now includes four source-labelled, fixed teaching specimens (steps 4/7/8/9).
    // Other landing pages keep the original 800-word guardrail.
    expect(count.words).toBeLessThanOrEqual(slug === 'liuyao' ? 1600 : 800);
    if (lang === 'zh') expect(count.cjk).toBeGreaterThanOrEqual(700);
    else expect(count.latin).toBeGreaterThanOrEqual(400);
  });

  it('has a visible link into the interactive module', () => {
    const href = appHref(slug, lang);
    const cta = new RegExp(`<a class="pl-btn" href="${href.replace(/[?]/g, '\\?')}">([^<]+)</a>`);
    expect(html).toMatch(cta);
    expect(html.match(cta)?.[1]).toBe(page.content.cta);
    expect(mainText).toContain(page.content.cta);
    if (slug !== 'overview') {
      expect(href).toContain(`#${slug}`);
      expect(href.startsWith('/pro/')).toBe(true);
    }
  });

  it('exposes the four Liuyao teaching specimens at stable step anchors', () => {
    if (slug !== 'liuyao') return;
    for (const step of [4, 7, 8, 9]) {
      expect(html).toContain(`id="pl-step-${step}"`);
    }
    const specimens = page.content.sections.flatMap(section => section.items ?? []).filter(item => item.knowledgeStep);
    expect(specimens).toHaveLength(4);
    for (const item of specimens) {
      expect(item.example).toBeTruthy();
      expect(item.practice).toBeTruthy();
      expect(mainText).toContain(item.example!);
      expect(mainText).toContain(item.practice!);
    }
  });

  it('links to every other landing page and to the other language', () => {
    for (const target of LANDING_SLUGS) {
      expect(html).toContain(`<a href="${landingPath(target, lang)}"`);
    }
    const other: Lang = lang === 'zh' ? 'en' : 'zh';
    expect(html).toContain(`href="${landingPath(slug, other)}" lang="${HTML_LANG[other]}" hreflang="${HTML_LANG[other]}"`);
  });

  it('keeps classical quotations in the original Chinese with a gloss', () => {
    if (!page.content.quote) return;
    const other = landingPage(slug, lang === 'zh' ? 'en' : 'zh');
    expect(other.content.quote?.text).toBe(page.content.quote.text);
    expect(html).toContain(`<blockquote lang="zh-CN">「${page.content.quote.text}」</blockquote>`);
    expect(mainText).toContain(page.content.quote.gloss);
  });

  it('has no template leftovers', () => {
    expect(html).not.toMatch(/undefined|NaN|\[object Object\]/);
  });
});

describe('content consistency', () => {
  it('has both languages for every slug, with the same structure', () => {
    for (const slug of LANDING_SLUGS) {
      const zh = LANDING_PAGES[slug].zh;
      const en = LANDING_PAGES[slug].en;
      expect(zh.slug).toBe(slug);
      expect(en.slug).toBe(slug);
      expect(zh.content.sections.map((s) => s.id)).toEqual(en.content.sections.map((s) => s.id));
      expect(zh.content.sections.map((s) => s.items?.length ?? 0)).toEqual(en.content.sections.map((s) => s.items?.length ?? 0));
      expect(zh.content.faq).toHaveLength(en.content.faq.length);
      expect(Boolean(zh.content.quote)).toBe(Boolean(en.content.quote));
    }
  });

  it('keeps the tradition-not-prediction framing on every page', () => {
    for (const { slug, lang } of COMBOS) {
      const { disclaimer } = landingPage(slug, lang).content;
      expect(disclaimer.length).toBeGreaterThan(10);
      if (lang === 'zh') expect(disclaimer).toMatch(/非科学预测|不是.*保证|供学习研究参考/);
      else expect(disclaimer.toLowerCase()).toMatch(/not (a )?(scientific|verified) prediction|not a guarantee|offered for study/);
    }
  });
});

describe('generator', () => {
  const tmp = (): string => fs.mkdtempSync(path.join(os.tmpdir(), 'pro-landings-'));

  it('writes every landing page except the Chinese overview, plus a sitemap', () => {
    const dir = tmp();
    const written = generateLandingPages(dir);
    const expected = COMBOS.filter((c) => !(c.slug === 'overview' && c.lang === 'zh')).map((c) => landingOutFile(c.slug, c.lang));
    expect(written).toEqual([...expected, 'sitemap.xml']);
    for (const { slug, lang } of COMBOS) {
      const file = path.join(dir, landingOutFile(slug, lang));
      if (slug === 'overview' && lang === 'zh') {
        // 中文总览由应用外壳承载，不单独成文件
        expect(fs.existsSync(file)).toBe(false);
        continue;
      }
      expect(fs.readFileSync(file, 'utf8')).toBe(renderLandingDocument(slug, lang));
    }
    const sitemap = fs.readFileSync(path.join(dir, 'sitemap.xml'), 'utf8');
    expect(sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    for (const { slug, lang } of COMBOS) expect(sitemap).toContain(`<loc>${landingUrl(slug, lang)}</loc>`);
    expect(sitemap).toBe(renderSitemap());
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('is deterministic: two runs produce identical bytes', () => {
    const a = tmp();
    const b = tmp();
    const filesA = generateLandingPages(a);
    const filesB = generateLandingPages(b);
    expect(filesA).toEqual(filesB);
    for (const rel of filesA) expect(fs.readFileSync(path.join(a, rel), 'utf8')).toBe(fs.readFileSync(path.join(b, rel), 'utf8'));
    fs.rmSync(a, { recursive: true, force: true });
    fs.rmSync(b, { recursive: true, force: true });
  });
});

describe('app shell overview (/pro/)', () => {
  const appHtml = [
    '<!doctype html>',
    '<html lang="zh-CN">',
    '<head>',
    '<meta charset="UTF-8" />',
    SEO_START,
    '<title>old</title>',
    SEO_END,
    '<script type="module" crossorigin src="/pro/assets/index-abc.js"></script>',
    '</head>',
    '<body>',
    LANDING_START,
    LANDING_END,
    '<div id="root"></div>',
    '</body>',
    '</html>',
  ].join('\n');
  const out = injectLandingIntoAppHtml(appHtml);

  it('replaces the head block with the overview SEO tags', () => {
    expect(out).not.toContain('<title>old</title>');
    expect(out).toContain(`<title>${LANDING_PAGES.overview.zh.seo.title}</title>`);
    expect(out).toContain('<link rel="canonical" href="https://www.yarrow.life/pro" />');
    expect(out).toContain('<link rel="alternate" hreflang="en" href="https://www.yarrow.life/pro/en" />');
    expect(out).toContain('<link rel="alternate" hreflang="zh-CN" href="https://www.yarrow.life/pro" />');
    expect(out).toContain('<link rel="alternate" hreflang="x-default" href="https://www.yarrow.life/pro" />');
    expect(jsonLdBlocks(out).map((b) => (b as { '@type': string })['@type'])).toEqual(['SoftwareApplication', 'FAQPage']);
    // 应用自己的脚本与挂载点原样保留
    expect(out).toContain('<script type="module" crossorigin src="/pro/assets/index-abc.js"></script>');
    expect(out).toContain('<div id="root"></div>');
  });

  it('embeds the overview copy so a crawler gets it without JavaScript', () => {
    expect(out).toContain('<div id="pro-landing">');
    expect(extractMainText(out)).toBe(extractMainText(renderAppOverviewEmbed('zh')));
    const count = countWords(extractMainText(out));
    expect(count.words).toBeGreaterThanOrEqual(400);
    expect(count.words).toBeLessThanOrEqual(800);
    for (const slug of MODULE_SLUGS) expect(out).toContain(`<a href="${landingPath(slug, 'zh')}"`);
    expect(out).toContain('<a class="pl-btn" href="/pro/">打开专业版</a>');
  });

  it('hides the embedded copy as soon as JavaScript is available', () => {
    expect(out).toContain('<script>document.documentElement.classList.add("js")</script>');
    expect(out).toContain('.js #pro-landing{display:none}');
  });

  it('fails loudly when the markers are missing', () => {
    expect(() => replaceBetween('<html></html>', SEO_START, SEO_END, 'x')).toThrow(/缺少标记/);
    expect(() => injectLandingIntoAppHtml('<html><body></body></html>')).toThrow(/缺少标记/);
  });
});

describe('sitemap', () => {  it('lists all twelve indexable URLs with alternates', () => {
    const sitemap = renderSitemap();
    expect([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])).toEqual(
      COMBOS.map(({ slug, lang }) => landingUrl(slug, lang)),
    );
    expect(sitemap).toContain('<xhtml:link rel="alternate" hreflang="x-default" href="https://www.yarrow.life/pro" />');
  });
});

describe('preview URL normalisation', () => {
  it('adds the trailing slash that vite preview needs for directory indexes', () => {
    expect(normalizeLandingUrl('/pro/qimen')).toBe('/pro/qimen/');
    expect(normalizeLandingUrl('/pro/en')).toBe('/pro/en/');
    expect(normalizeLandingUrl('/pro/en/liuyao?x=1')).toBe('/pro/en/liuyao/?x=1');
    expect(normalizeLandingUrl('/pro/qimen#top')).toBe('/pro/qimen/#top');
  });

  it('leaves everything else alone', () => {
    expect(normalizeLandingUrl('/pro/')).toBe('/pro/');
    expect(normalizeLandingUrl('/pro')).toBe('/pro');
    expect(normalizeLandingUrl('/pro/qimen/')).toBe('/pro/qimen/');
    expect(normalizeLandingUrl('/pro/assets/index-abc.js')).toBe('/pro/assets/index-abc.js');
    expect(normalizeLandingUrl('/pro/api/almanac')).toBe('/pro/api/almanac');
    expect(normalizeLandingUrl('/pro/qimenx')).toBe('/pro/qimenx');
    expect(normalizeLandingUrl(undefined)).toBeUndefined();
  });
});

it('covers exactly the six required landing pages per language', () => {
  const required: LandingSlug[] = ['overview', 'liuyao', 'bazi', 'qimen', 'meihua', 'almanac'];
  expect([...LANDING_SLUGS]).toEqual(required);
  expect(COMBOS).toHaveLength(12);
});
