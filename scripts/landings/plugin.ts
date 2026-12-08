// Vite 插件：构建时产出落地页。
// 1) transformIndexHtml（post）：给应用外壳 dist/index.html 换上总览页的 SEO 标签，并嵌入无 JS 可见的总览内容；
// 2) closeBundle：把其余 11 个落地页与 sitemap.xml 写成静态文件（真实路径，优先于任何 SPA 兜底）。
// 全程本地字符串渲染，不起浏览器、不联网，输出只取决于仓库内容。
import path from 'node:path';
import type { Plugin } from 'vite';
import { LANDING_SLUGS, landingPath } from '../../src/landings/paths';
import { generateLandingPages } from './generate';
import { appEmbedCss, appHeadPreScript, renderAppOverviewEmbed, renderHeadTags } from './render';

export const SEO_START = '<!-- pro:seo:start -->';
export const SEO_END = '<!-- pro:seo:end -->';
export const LANDING_START = '<!-- pro:landing:start -->';
export const LANDING_END = '<!-- pro:landing:end -->';

/** 替换两个标记之间的内容；标记缺失时抛错（宁可构建失败，也不要悄悄产出缺 SEO 的页面） */
export function replaceBetween(html: string, start: string, end: string, replacement: string): string {
  const a = html.indexOf(start);
  const b = html.indexOf(end);
  if (a < 0 || b < 0 || b < a) {
    throw new Error(`[pro-landings] index.html 缺少标记 ${start} … ${end}`);
  }
  return `${html.slice(0, a + start.length)}\n${replacement}\n${html.slice(b)}`;
}

/** 给应用外壳 HTML 注入总览落地页：<head> 的 SEO 标签 + 隐藏规则，<body> 开头的内容块 */
export function injectLandingIntoAppHtml(html: string): string {
  const head = [
    renderHeadTags('overview', 'zh'),
    appHeadPreScript(),
    `<style id="pro-landing-css">${appEmbedCss()}</style>`,
  ].join('\n');
  return replaceBetween(replaceBetween(html, SEO_START, SEO_END, head), LANDING_START, LANDING_END, renderAppOverviewEmbed('zh'));
}

export function proLandings(): Plugin[] {
  return [proLandingsBuild(), proLandingsPreview()];
}

function proLandingsBuild(): Plugin {
  let outDir = path.resolve(process.cwd(), 'dist');
  return {
    name: 'pro-landings',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        return injectLandingIntoAppHtml(html);
      },
    },
    closeBundle() {
      const files = generateLandingPages(outDir);
      this.info(`[pro-landings] wrote ${files.length} files to ${path.relative(process.cwd(), outDir) || '.'}`);
    },
  };
}

/** 需要补尾斜杠才能命中目录索引的落地页路径（不含 /pro/ 本身） */
const INDEXED_PATHS = new Set(
  LANDING_SLUGS.flatMap((slug) => [landingPath(slug, 'zh'), landingPath(slug, 'en')]).filter((p) => p !== '/pro/'),
);

/**
 * vite preview 的静态服务器只对带尾斜杠的路径做目录索引（/pro/qimen/ → dist/qimen/index.html），
 * 不带尾斜杠会落到 SPA 兜底。线上静态托管对两种写法都返回 200，所以这里只把本地预览对齐线上：
 * 规范地址（不带尾斜杠）补上尾斜杠再交给静态服务器。
 */
export function normalizeLandingUrl(url: string | undefined): string | undefined {
  if (!url) return url;
  const cut = url.search(/[?#]/);
  const pathname = cut < 0 ? url : url.slice(0, cut);
  const rest = cut < 0 ? '' : url.slice(cut);
  return INDEXED_PATHS.has(pathname) ? `${pathname}/${rest}` : url;
}

function proLandingsPreview(): Plugin {
  return {
    name: 'pro-landings-preview',
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        req.url = normalizeLandingUrl(req.url);
        next();
      });
    },
  };
}
