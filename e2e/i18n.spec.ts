// 语言切换与落地页的浏览器测试（Playwright 管理预览服务）。
// 覆盖：默认中文、切换后文案与 <html lang> 同步、刷新后保持、?lang=en 深链、落地页真实路径、无 JS 时总览可读。
import { expect, test } from '@playwright/test';

const ZH_TITLE = '专业版 Pro · 六爻八字奇门梅花黄历研习工作流 | Yarrow';
const EN_TITLE = 'Yarrow Pro — Liuyao, BaZi, Qi Men, Mei Hua and Almanac';

test('language switch: default Chinese, switches copy and html lang, persists across reloads', async ({ page }) => {
  await page.goto('/pro/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
  await expect(page).toHaveTitle(ZH_TITLE);
  await expect(page.getByRole('tab', { name: /每日黄历/ })).toHaveAttribute('aria-selected', 'false');

  await page.getByRole('group', { name: '界面语言' }).getByRole('button', { name: 'EN' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page).toHaveTitle(EN_TITLE);
  await expect(page.getByRole('tab', { name: /Almanac/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Divination Study Workflow' })).toBeVisible();
  // 模块标题层跟着切换
  await page.getByRole('tab', { name: /Liuyao/ }).click();
  await expect(page.getByText('Nine-step study workflow')).toBeVisible();
  await expect(page.evaluate(() => localStorage.getItem('yarrow-pro-lang'))).resolves.toBe('en');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('tab', { name: /Qi Men/ })).toBeVisible();

  await page.getByRole('group', { name: 'Interface language' }).getByRole('button', { name: '中文' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
  // 之前点过六爻标签，URL hash 仍是 #liuyao，刷新与切换语言都不丢
  await expect(page.getByRole('tab', { name: /六爻/ })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText('九步研习工作流')).toBeVisible();
  await expect(page.evaluate(() => localStorage.getItem('yarrow-pro-lang'))).resolves.toBe('zh');
});

test('?lang=en deep link starts in English, keeps the hash route and cleans the URL', async ({ page }) => {
  await page.goto('/pro/?lang=en#qimen');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('tab', { name: /Qi Men/ })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText('Eleven-step study workflow')).toBeVisible();
  await expect(page).toHaveURL(/\/pro\/#qimen$/);
  await expect(page.evaluate(() => localStorage.getItem('yarrow-pro-lang'))).resolves.toBe('en');
});

test('existing hash routes still load the app in Chinese', async ({ page }) => {
  // 线上 /pro（无尾斜杠）由主站反代到本应用根路径；本地预览要求 /pro/
  await page.goto('/pro/#qimen');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
  await expect(page.getByRole('tab', { name: /奇门/ })).toHaveAttribute('aria-selected', 'true');
  await page.goto('/pro/#almanac');
  await expect(page.getByRole('main', { name: '每日黄历' })).toBeVisible();
  // 预渲染的总览块在应用挂载后移除，页面只剩应用
  await expect(page.locator('#pro-landing')).toHaveCount(0);
});

test.describe('landing pages at real paths', () => {
  const pages = [
    { path: '/pro/liuyao', lang: 'zh-CN', h1: '六爻排盘与九步研习工作流', cta: '/pro/#liuyao' },
    { path: '/pro/bazi', lang: 'zh-CN', h1: '八字排盘与十三步研习工作流', cta: '/pro/#bazi' },
    { path: '/pro/qimen', lang: 'zh-CN', h1: '奇门遁甲排盘与十一步研习工作流', cta: '/pro/#qimen' },
    { path: '/pro/meihua', lang: 'zh-CN', h1: '梅花易数起卦与十步研习工作流', cta: '/pro/#meihua' },
    { path: '/pro/almanac', lang: 'zh-CN', h1: '每日黄历：宜忌、时辰与节气', cta: '/pro/#almanac' },
    { path: '/pro/en', lang: 'en', h1: /A study workflow for Chinese divination arts/, cta: '/pro/?lang=en' },
    { path: '/pro/en/liuyao', lang: 'en', h1: 'Liuyao charting and a nine-step study workflow', cta: '/pro/?lang=en#liuyao' },
    { path: '/pro/en/bazi', lang: 'en', h1: 'BaZi charting and a thirteen-step study workflow', cta: '/pro/?lang=en#bazi' },
    { path: '/pro/en/qimen', lang: 'en', h1: 'Qi Men Dun Jia charting and an eleven-step study workflow', cta: '/pro/?lang=en#qimen' },
    { path: '/pro/en/meihua', lang: 'en', h1: 'Mei Hua Yi Shu casting and a ten-step study workflow', cta: '/pro/?lang=en#meihua' },
    { path: '/pro/en/almanac', lang: 'en', h1: 'Daily Chinese almanac: suitable activities, hours and solar terms', cta: '/pro/?lang=en#almanac' },
  ];

  for (const item of pages) {
    test(`${item.path} renders its own document and links into the module`, async ({ page }) => {
      const response = await page.goto(item.path);
      expect(response?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', item.lang);
      await expect(page.getByRole('heading', { level: 1, name: item.h1 })).toBeVisible();
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://www.yarrow.life${item.path}`);
      await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveCount(1);
      await expect(page.locator('link[rel="alternate"][hreflang="zh-CN"]')).toHaveCount(1);
      await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveCount(1);
      await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(2);
      // 落地页不加载应用脚本
      await expect(page.locator('#root')).toHaveCount(0);

      await page.locator('main a.pl-btn').click();
      await page.waitForURL((url) => url.pathname === '/pro/');
      await expect(page.locator('html')).toHaveAttribute('lang', item.lang);
      if (item.cta.includes('#')) {
        const tab = item.cta.split('#')[1];
        const names: Record<string, RegExp> = { liuyao: /六爻|Liuyao/, bazi: /八字|BaZi/, qimen: /奇门|Qi Men/, meihua: /梅花|Mei Hua/, almanac: /每日黄历|Almanac/ };
        await expect(page.getByRole('tab', { name: names[tab] })).toHaveAttribute('aria-selected', 'true');
      }
    });
  }
});

test('overview copy is readable without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/pro/');
  await expect(page.locator('#pro-landing')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: '传统术数研习工作流：六爻、八字、奇门、梅花与每日黄历' })).toBeVisible();
  await expect(page.getByRole('link', { name: '打开专业版' }).first()).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://www.yarrow.life/pro/');
  await context.close();
});

test('About Pro panel shows the same overview copy in the current language', async ({ page }) => {
  await page.goto('/pro/');
  await page.getByText('关于专业版', { exact: true }).click();
  await expect(page.getByRole('heading', { name: '传统术数研习工作流：六爻、八字、奇门、梅花与每日黄历' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('group', { name: '界面语言' }).getByRole('button', { name: 'EN' }).click();
  await page.getByText('About Pro').click();
  await expect(page.getByRole('heading', { name: /A study workflow for Chinese divination arts/ })).toBeVisible();
});

// 英文标签比中文长：逐档宽度确认顶栏（含语言切换）不会把页面撑出横向滚动
for (const width of [320, 375, 390, 640, 768, 1024, 1280, 1536]) {
  test(`header fits at ${width}px in both languages`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const lang of ['zh', 'en']) {
      await page.goto(`/pro/?lang=${lang}`);
      await page.waitForSelector('[role="tablist"]');
      const bounds = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth, body: document.body.scrollWidth }));
      expect(bounds.document, `${lang} document`).toBeLessThanOrEqual(bounds.viewport + 2);
      expect(bounds.body, `${lang} body`).toBeLessThanOrEqual(bounds.viewport + 2);
      await expect(page.getByRole('tab', { name: lang === 'zh' ? /每日黄历/ : /Almanac/ })).toBeVisible();
      const toggle = page.getByRole('group', { name: lang === 'zh' ? '界面语言' : 'Interface language' });
      await expect(toggle).toBeVisible();
      expect((await toggle.boundingBox())!.height).toBeGreaterThanOrEqual(32);
      await expect(page.getByText(lang === 'zh' ? '关于专业版' : 'About Pro', { exact: true })).toBeVisible();
    }
  });
}
