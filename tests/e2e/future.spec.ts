import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
let errors: string[];
let scripts: string[];

test.beforeEach(({ page }) => {
  errors = [];
  scripts = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => r.resourceType() === 'script' && scripts.push(r.url()));
});
test.afterEach(() => expect(errors).toEqual([]));

const seed = (page: Page, state: Record<string, unknown>) =>
  page.addInitScript((s) => {
    if (!localStorage.getItem('svaa.v2')) localStorage.setItem('svaa.v2', JSON.stringify({ state: s, version: 0 }));
  }, state);

test('landing shows the 3D scene, can be paused, and scrolls to the end', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Start messy. Keep the thread.');
  await expect(page.locator('.stage-3d canvas')).toHaveCount(1);
  await page.getByRole('heading', { name: /Your work is/ }).scrollIntoViewIfNeeded();
  await expect(page.getByRole('list', { name: /workspace holds/ })).toBeVisible();
  await page.getByRole('button', { name: 'Pause motion' }).click();
  await expect(page.locator('.stage-3d')).toHaveCount(0);
  await expect(page.locator('.still-network')).toBeVisible();
  await page.getByRole('button', { name: 'Play motion' }).click();
  await expect(page.locator('.stage-3d canvas')).toHaveCount(1);
  // Leaving the page must release the scene without errors.
  await page.getByRole('link', { name: 'Get started' }).click();
  await expect(page.locator('.stage-3d')).toHaveCount(0);
});

test('reduced motion gets a still page and never downloads Three.js', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.still-network')).toBeVisible();
  await expect(page.locator('.stage-3d')).toHaveCount(0);
  await page.waitForLoadState('networkidle');
  expect(scripts.filter((url) => /network-/.test(url))).toEqual([]);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('without WebGL the landing falls back', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return /webgl/.test(type) ? null : (original as (...a: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof original;
  });
  // Three.js reports the failed context itself; that message is expected here.
  await page.goto('/');
  await expect(page.locator('.still-network')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Find your work style →' }).first()).toBeVisible();
  errors = errors.filter((e) => !/WebGL/i.test(e));
});

for (const theme of ['light', 'dark']) {
  test(`landing passes axe in ${theme}`, async ({ page }) => {
    await seed(page, { theme, motion: 'off' });
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
    const result = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  });
}

test('landing fits 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('pointer effects: buttons lean, cards tilt, and off means off', async ({ page }) => {
  await seed(page, { onboarded: true, motion: 'full', mode: 'visual' });
  await page.goto('/#/home');
  const tile = page.locator('.tile').first();
  await expect(tile).toBeVisible();
  await page.waitForTimeout(1200);
  await tile.hover({ position: { x: 12, y: 12 } });
  await expect.poll(() => tile.evaluate((e) => e.style.getPropertyValue('--rx'))).not.toBe('');
  await page.getByRole('button', { name: 'Pause motion' }).click();
  await tile.hover({ position: { x: 20, y: 20 } });
  await expect(page.locator('html')).not.toHaveClass(/pointer-fx/);
  expect(await tile.evaluate((e) => e.style.getPropertyValue('--rx'))).toBe('');
});
