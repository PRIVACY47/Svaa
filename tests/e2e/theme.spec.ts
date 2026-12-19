import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const toggle = (page: Page, to: 'dark' | 'light') => page.getByRole('button', { name: `Switch to ${to} theme` }).first();

test('the landing page, setup and workspace switch between light and dark, and the choice stays', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
  const html = page.locator('html');
  for (const path of ['/', '/#/setup', '/#/home']) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    for (const theme of ['dark', 'light'] as const) {
      await toggle(page, theme).click();
      await expect(html).toHaveAttribute('data-theme', theme);
      const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
      expect(result.violations.map((v) => v.id), `${path} ${theme}`).toEqual([]);
    }
  }
  await toggle(page, 'dark').click();
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(toggle(page, 'light')).toBeVisible();
});

test('the theme switch fits 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of ['/', '/#/setup']) {
    await page.goto(path);
    await page.reload(); // otherwise the previous screen can linger while the next one loads
    const button = toggle(page, 'dark');
    await expect(button).toBeVisible();
    const box = (await button.boundingBox())!;
    expect(box.x + box.width, path).toBeLessThanOrEqual(320);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320);
  }
  await page.goto('/#/home');
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
});

test('the logo goes to the landing page from the workspace, setup and the phone menu', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const landing = page.getByRole('heading', { level: 1, name: /straight lines/ });
  const logo = () => page.getByRole('link', { name: 'Svaa, landing page' });
  for (const path of ['/#/home', '/#/setup']) {
    await page.goto(path);
    await page.reload();
    await logo().click();
    await expect(landing).toBeVisible();
  }
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/#/projects');
  await page.reload();
  await page.getByRole('button', { name: 'Open menu' }).click();
  await logo().click();
  await expect(landing).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
