import { expect, test } from '@playwright/test';
import { fits, saved, scan, settled, visit } from './help';

let errors: string[];
test.beforeEach(({ page }) => {
  errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
});
test.afterEach(() => expect(errors).toEqual([]));

const everyday = ['/home', '/notes', '/notes/call-taxi', '/thoughts', '/projects', '/new'];
const deeper = ['/ask', '/people', '/settings', ...['canvas', 'map', 'steps', 'document', 'files'].map((v) => `/project/hotel-rebrand/${v}`)];
for (const theme of ['light', 'dark']) {
  for (const [name, paths] of [['everyday screens', everyday], ['project, answers and settings', deeper]] as const) {
    test(`${name} pass axe in the ${theme} theme`, async ({ page }) => {
      test.setTimeout(60_000);
      await settled(page, { theme });
      for (const path of paths) { await visit(page, path); await page.waitForTimeout(250); await scan(page, path); }
    });
  }
}

test('no screen scrolls sideways on a small phone, and the menu works', async ({ page }) => {
  await settled(page);
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of [...everyday, ...deeper]) { await visit(page, path); await page.waitForTimeout(150); await fits(page, path); }
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('dialog').getByRole('link', { name: 'Ideas' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Ideas' })).toBeVisible();
});

test('every way of arranging Home fits, and passes axe', async ({ page }) => {
  test.setTimeout(60_000);
  await settled(page);
  for (const style of ['lightning', 'deep', 'branching', 'visual', 'organizer']) {
    await page.setViewportSize({ width: 1280, height: 850 });
    await visit(page, '/home');
    await page.evaluate((s) => { const all = JSON.parse(localStorage.getItem('svaa.v2')!); all.state.style = s; localStorage.setItem('svaa.v2', JSON.stringify(all)); }, style);
    await page.reload();
    await expect(page.locator('h1')).toBeVisible();
    await scan(page, style);
    await page.setViewportSize({ width: 320, height: 700 });
    await page.waitForTimeout(120);
    await fits(page, style);
  }
});

test('search finds anything, keeps focus inside, and gives it back', async ({ page }) => {
  await settled(page);
  await visit(page, '/home');
  const trigger = page.getByRole('button', { name: 'Search', exact: true });
  await trigger.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await scan(page, 'search');
  for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true); }
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox', { name: 'Search everything' }).fill('uncoated');
  await expect(page.getByRole('option', { name: /Paper/ })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/hotel-rebrand\/canvas\?card=h-paper/);
});

test('a thought is one shortcut away, goes where it belongs, and stays', async ({ page }) => {
  await settled(page);
  await visit(page, '/home');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await page.keyboard.press('Control+j');
  await expect(page.locator('#bar-text')).toBeFocused();
  await page.keyboard.type('Thank Ruth for the introduction');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: /Ideas|Museum|Kept|Saved/ }).first()).toBeVisible();
  await page.reload();
  expect(JSON.stringify(await saved(page))).toContain('Thank Ruth for the introduction');
});

test('comfort settings apply at once and stay', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await settled(page, { motion: null, theme: null });
  await visit(page, '/settings');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
  await page.getByRole('group', { name: 'Movement' }).getByRole('button', { name: 'Softer' }).click();
  await page.getByRole('group', { name: 'Light or dark' }).getByRole('button', { name: 'Dark', exact: true }).click();
  await page.getByRole('switch', { name: 'Larger text' }).click();
  await page.reload();
  for (const [name, value] of [['data-motion', 'calm'], ['data-theme', 'dark'], ['data-text', 'large']]) await expect(page.locator('html')).toHaveAttribute(name, value);
});
