import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
let errors: string[];

test.beforeEach(({ page }) => {
  errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
});
test.afterEach(() => expect(errors).toEqual([]));

async function scan(page: Page, label: string) {
  const result = await new AxeBuilder({ page }).withTags(tags).analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`), label).toEqual([]);
}

// Motion off for scans, so nothing is measured mid-fade.
const still = (page: Page, theme: string) =>
  page.addInitScript((t) => localStorage.setItem('svaa.v2', JSON.stringify({ state: { theme: t, motion: 'off' }, version: 0 })), theme);

for (const theme of ['light', 'dark']) {
  test(`shell, pages and dialogs pass axe in the ${theme} theme`, async ({ page }) => {
    await still(page, theme);
    for (const path of ['/#/home', '/#/settings', '/#/thoughts']) {
      await page.goto(path);
      await expect(page.locator('h1')).toBeVisible();
      await scan(page, path);
    }
    for (const name of ['Search', 'Capture a thought']) {
      await page.getByRole('button', { name, exact: true }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await scan(page, name);
      await page.keyboard.press('Escape');
    }
  });
}

test('dialogs trap focus and return it', async ({ page }) => {
  await page.goto('/#/home');
  const trigger = page.getByRole('button', { name: 'Search', exact: true });
  await trigger.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press('Tab');
    expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('skip link, capture shortcut and saved work', async ({ page }) => {
  await page.goto('/#/home');
  await expect(page.locator('h1')).toBeVisible(); // screens now load on demand
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await page.keyboard.press('Control+j');
  await page.getByLabel('What’s on your mind?').fill('A saved thought');
  await page.getByRole('button', { name: 'Save idea' }).click();
  await page.reload();
  await expect(page.locator('h1')).toBeVisible();
  await page.keyboard.press('Control+k');
  await page.getByRole('searchbox').fill('A saved thought');
  await expect(page.getByRole('dialog').getByRole('link', { name: /A saved thought/ })).toBeVisible();
});

test('reduced motion shows content without entrance animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/home');
  await expect(page.locator('h1')).toBeVisible();
  const styles = await page.evaluate(() => [...document.querySelectorAll('main header, main li')].map((e) => getComputedStyle(e).opacity));
  expect(styles.every((opacity) => opacity === '1')).toBe(true);
  // The thread must be drawn in full at once.
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('motion and theme choices persist', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/settings');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
  await page.getByRole('radio', { name: 'Fades' }).click();
  await page.getByRole('radio', { name: 'Dark' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'calm');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('no sideways scrolling at 320px, and the menu works', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of ['/#/home', '/#/settings']) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('dialog').getByRole('link', { name: 'Ideas' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Ideas' })).toBeVisible();
});
