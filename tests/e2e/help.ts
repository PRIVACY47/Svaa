import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
/** Opens the app as someone who has already set it up. */
export const settled = (page: Page, state: Record<string, unknown> = {}) =>
  page.addInitScript((s) => { if (!localStorage.getItem('svaa.v2')) localStorage.setItem('svaa.v2', JSON.stringify({ state: { onboarded: true, motion: 'off', theme: 'light', ...s }, version: 2 })); }, state);
export const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('svaa.v2')!).state);
export async function scan(page: Page, label: string) {
  const result = await new AxeBuilder({ page }).withTags(tags).analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => n.target).join(', ')}`), label).toEqual([]);
}
export async function fits(page: Page, label: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), label).toBeLessThanOrEqual(0);
}
/** Goes to a screen inside the running app. */
export async function visit(page: Page, path: string) {
  await page.goto(`/#${path}`);
  await expect(page.locator('h1').first()).toBeAttached();
}
