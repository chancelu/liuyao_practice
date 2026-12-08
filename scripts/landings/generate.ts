// 构建期生成落地页：把 12 个可索引地址对应的静态 HTML 写进构建产物。
// 中文总览（/pro/）不是独立文件——它嵌在应用外壳 dist/index.html 里，由 plugin.ts 的 transformIndexHtml 注入。
import fs from 'node:fs';
import path from 'node:path';
import { LANDING_SLUGS, landingOutFile } from '../../src/landings/paths';
import { renderLandingDocument, renderSitemap } from './render';

const LANGS = ['zh', 'en'] as const;

/** 写入除中文总览外的全部落地页与 sitemap.xml，返回相对 dist/ 的文件列表（顺序固定，输出可复现） */
export function generateLandingPages(outDir: string): string[] {
  const written: string[] = [];
  for (const slug of LANDING_SLUGS) {
    for (const lang of LANGS) {
      if (slug === 'overview' && lang === 'zh') continue;
      const rel = landingOutFile(slug, lang);
      const abs = path.join(outDir, rel);
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, renderLandingDocument(slug, lang), 'utf8');
      written.push(rel);
    }
  }
  fs.writeFileSync(path.join(outDir, 'sitemap.xml'), renderSitemap(), 'utf8');
  written.push('sitemap.xml');
  return written;
}
