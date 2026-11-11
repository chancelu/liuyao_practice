import { test, expect } from '@playwright/test';
import path from 'node:path';

const output = process.env.YARROW_VISUAL_OUTPUT;

for (const timezoneId of ['Asia/Shanghai', 'America/Los_Angeles']) {
  test.describe(timezoneId, () => {
    test.use({ timezoneId });
    test('full Chinese almanac uses Beijing day, complete hours and no AI request', async ({ page }, info) => {
      await page.clock.install({ time: new Date('2026-11-11T07:30:00Z') });
      const writes: string[] = [], errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', route => {
        const req = route.request(), url = new URL(req.url());
        if (url.pathname.startsWith('/api/')) {
          if (req.method() !== 'GET') writes.push(url.pathname);
          return route.fulfill({ contentType: 'application/json', body: '{"serverKey":false}' });
        }
        if (!['GET', 'HEAD'].includes(req.method())) { writes.push(url.pathname); return route.abort(); }
        if (url.origin !== new URL(test.info().project.use.baseURL as string || 'http://127.0.0.1:3047').origin) return route.abort();
        return route.continue();
      });
      await page.goto('/pro/#almanac');
      const tab = page.getByRole('tab', { name: /每日黄历/ });
      await expect(tab).toHaveAttribute('aria-selected', 'true');
      const calendar = page.getByRole('main', { name: '每日黄历' });
      await expect(calendar).toBeVisible();
      await expect(calendar.locator('time[data-almanac-date]')).toHaveAttribute('datetime', '2026-11-11');
      await expect(calendar.getByRole('heading', { name: '今日宜忌', exact: true })).toBeVisible();
      await expect(calendar.locator('[data-daily-yi] .almanac-term')).toHaveCount(7);
      await expect(calendar.locator('[data-daily-ji] .almanac-term')).toHaveCount(12);
      for (const title of ['历法与神煞', '吉神方位', '节气与节日', '十二时辰', '黄历怎么读']) {
        await expect(calendar.getByRole('heading', { name: title, exact: true })).toBeVisible();
      }
      await expect(calendar.locator('[data-hour-segment]')).toHaveCount(13);
      await expect(calendar.locator('[data-hour-segment="00:00"]')).toContainText('甲子');
      await expect(calendar.locator('[data-hour-segment="23:00"]')).toContainText('丙子');
      await expect(calendar.locator('[data-hour-current="true"]')).toHaveCount(1);
      await expect(calendar).not.toContainText(/Favorable|Better to avoid|Beginning of Winter|Generating|AI 解读/);
      const bounds = await page.evaluate(() => ({ viewport: innerWidth, width: document.documentElement.scrollWidth }));
      expect(bounds.width).toBeLessThanOrEqual(bounds.viewport + 2);
      const notes = calendar.getByText('数据来源与历法约定', { exact: true });
      await notes.click();
      await expect(calendar).toContainText('lunar-javascript 1.7.7');
      if (output) {
        await calendar.evaluate(node => node.scrollTo({ top: 0, behavior: 'instant' }));
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        await page.screenshot({ path: path.join(output, `yarrow-pro-almanac-20261111-${info.project.name}-${timezoneId.replaceAll('/', '-')}-hero.png`), fullPage: false });
        await calendar.getByRole('heading', { name: '十二时辰', exact: true }).scrollIntoViewIfNeeded();
        await page.screenshot({ path: path.join(output, `yarrow-pro-almanac-20261111-${info.project.name}-${timezoneId.replaceAll('/', '-')}-hours.png`), fullPage: false });
      }
      expect(writes).toEqual([]); expect(errors).toEqual([]);
    });
  });
}

test('midnight update, resume and tab activation keep tools mounted', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-11T15:59:58Z') });
  await page.route('**/api/**', route => route.fulfill({ contentType: 'application/json', body: '{"serverKey":false}' }));
  await page.goto('/pro/');
  const firstPanel = page.getByRole('tabpanel', { name: /六爻/ });
  const input = firstPanel.locator('textarea').first();
  await input.fill('仅在浏览器保留的研习问题');
  await page.getByRole('tab', { name: /每日黄历/ }).click();
  const date = page.locator('[data-almanac-date]');
  await expect(date).toHaveAttribute('datetime', '2026-11-11');
  await page.clock.fastForward(3_000);
  await expect(date).toHaveAttribute('datetime', '2026-11-12');
  await page.getByRole('tab', { name: /六爻/ }).click();
  await expect(input).toHaveValue('仅在浏览器保留的研习问题');
  await page.clock.setSystemTime(new Date('2026-11-13T03:00:00Z'));
  await page.getByRole('tab', { name: /每日黄历/ }).click();
  await expect(date).toHaveAttribute('datetime', '2026-11-13');
  await page.clock.setSystemTime(new Date('2026-11-14T03:00:00Z'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(date).toHaveAttribute('datetime', '2026-11-14');
  await page.clock.setSystemTime(new Date('2026-11-15T03:00:00Z'));
  await page.evaluate(() => window.dispatchEvent(new Event('pageshow')));
  await expect(date).toHaveAttribute('datetime', '2026-11-15');
  await page.getByRole('tab', { name: /每日黄历/ }).press('Home');
  await expect(page.getByRole('tab', { name: /六爻/ })).toBeFocused();
  await page.getByRole('tab', { name: /六爻/ }).press('End');
  await expect(page.getByRole('tab', { name: /每日黄历/ })).toBeFocused();
  await expect(page.getByRole('tab', { name: /每日黄历/ })).toHaveAttribute('aria-selected', 'true');
  await page.goBack();
  await expect(page.getByRole('tab', { name: /六爻/ })).toHaveAttribute('aria-selected', 'true');
});

test('unsupported clock shows a recoverable error without crashing existing tools', async ({ page }) => {
  await page.clock.install({ time: new Date('2200-01-01T00:00:00Z') });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/api/**', route => route.fulfill({ contentType: 'application/json', body: '{"serverKey":false}' }));
  await page.goto('/pro/#almanac');
  await expect(page.getByRole('alert')).toContainText('检查设备日期与时间');
  await expect(page.getByRole('status')).toHaveText('校准未完成');
  await page.clock.setSystemTime(new Date('2026-11-11T07:00:00Z'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.locator('[data-almanac-date]')).toHaveAttribute('datetime', '2026-11-11');
  await expect(page.getByRole('alert')).toHaveCount(0);
  await page.clock.setSystemTime(new Date('2200-01-01T00:00:00Z'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.getByRole('alert')).toContainText('当前保留 2026-11-11');
  await expect(page.getByRole('status')).toHaveText('校准未完成');
  await page.clock.setSystemTime(new Date('2026-11-12T07:00:00Z'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.locator('[data-almanac-date]')).toHaveAttribute('datetime', '2026-11-12');
  await page.getByRole('tab', { name: /六爻/ }).click();
  await expect(page.getByRole('tabpanel', { name: /六爻/ }).locator('textarea').first()).toBeVisible();
  expect(errors).toEqual([]);
});

for (const width of [320, 390, 768, 1440]) {
  test(`responsive tabs and detailed content at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route('**/api/**', route => route.fulfill({ contentType: 'application/json', body: '{"serverKey":false}' }));
    await page.goto('/pro/#almanac');
    await expect(page.getByRole('main', { name: '每日黄历' })).toBeVisible();
    const bounds = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth, body: document.body.scrollWidth }));
    expect(bounds.document).toBeLessThanOrEqual(bounds.viewport + 2);
    expect(bounds.body).toBeLessThanOrEqual(bounds.viewport + 2);
    const tab = page.getByRole('tab', { name: /每日黄历/ });
    await expect(tab).toBeVisible();
    expect((await tab.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    if (output) await page.screenshot({ path: path.join(output, `yarrow-pro-almanac-20261111-${info.project.name}-${width}-responsive.png`), fullPage: false });
  });
}
