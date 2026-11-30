import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const pages = ['/', '/#/setup', '/#/home'];

test('every header switches between light and dark, and the choice stays', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
  const html = page.locator('html');
  const group = page.getByRole('banner').getByRole('group', { name: 'Colour theme' });
  for (const path of pages) {
    await page.goto(path);
    for (const [name, theme] of [['Dark', 'dark'], ['Light', 'light']]) {
      await group.getByRole('button', { name }).click();
      await expect(html).toHaveAttribute('data-theme', theme);
      await expect(group.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
      const result = await new AxeBuilder({ page }).include('header').analyze();
      expect(result.violations.map((v) => v.id), `${path} ${theme}`).toEqual([]);
    }
  }
  await group.getByRole('button', { name: 'Dark' }).click();
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'dark');
});

test('headers with the switch fit 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of pages) {
    await page.goto(path);
    await page.reload(); // otherwise the previous screen can linger while the next one loads
    const group = page.getByRole('group', { name: 'Colour theme' });
    await expect(group).toBeVisible();
    const box = (await group.boundingBox())!;
    expect(box.x + box.width, path).toBeLessThanOrEqual(320);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320);
    const buttons = await page.getByRole('banner').getByRole('button').all();
    for (const button of buttons) {
      const b = (await button.boundingBox())!;
      expect(b.x + b.width, `${path} header button`).toBeLessThanOrEqual(320);
    }
  }
});

test('the logo goes to the landing page from the workspace, setup and the phone menu', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const landing = page.getByRole('heading', { level: 1, name: /Start messy/ });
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
