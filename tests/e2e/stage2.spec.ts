import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const styles = ['lightning', 'deep', 'branching', 'visual', 'organizer'];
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

const seed = (page: Page, state: Record<string, unknown>) =>
  page.addInitScript((s) => {
    if (!localStorage.getItem('svaa.v2')) localStorage.setItem('svaa.v2', JSON.stringify({ state: s, version: 0 }));
  }, state);

const next = (page: Page) => page.getByRole('button', { name: /^(Continue|See my work style)/ });

async function answerAll(page: Page, letter: number) {
  for (let q = 1; q <= 10; q++) {
    await expect(page.getByText(`Question ${q} of 10`)).toBeVisible();
    await page.getByRole('radio').nth(letter).click();
    await next(page).click();
  }
}

for (const motion of ['full', 'off']) {
  test(`quiz from first visit to dashboard, motion ${motion}`, async ({ page }) => {
    test.setTimeout(90_000); // two full runs with transitions
    await seed(page, { motion });
    await page.goto('/');
    await page.getByRole('link', { name: 'Find your work style' }).first().click();
    await expect(page).toHaveURL(/#\/setup/);
    // The picture on the right starts as a standard Home and changes with each answer.
    await expect(page.getByText('A calm, standard Home')).toBeVisible();
    await expect(next(page)).toBeDisabled();
    await page.getByRole('radio').nth(2).click();
    await expect(page.getByText('A calm, standard Home')).toHaveCount(0);
    await expect(page.getByRole('img', { name: /Home layout for a/ })).toBeVisible();
    await next(page).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page.getByRole('radio').nth(2)).toBeChecked();
    await answerAll(page, 2);
    await expect(page.getByRole('heading', { level: 1, name: 'Deep Diver' })).toBeFocused();
    expect(await page.locator('blockquote').count()).toBe(2);
    await page.getByRole('button', { name: 'Review my answers' }).click();
    await expect(page.getByText('Question 1 of 10')).toBeVisible();
    await answerAll(page, 2);
    await page.getByRole('button', { name: 'Open my Home' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Samira');
    await expect(page.getByRole('button', { name: /Resume reading/ })).toBeVisible(); // the Deep Diver's Home
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Continue where you left off' }).first()).toBeVisible();
  });
}

test('quiz can be answered with the keyboard and skipped', async ({ page }) => {
  await page.goto('/#/setup');
  await page.getByRole('radio').first().focus();
  await page.keyboard.press('ArrowDown', { delay: 100 }); // held like a real key press
  await expect(page.getByRole('radio').nth(1)).toBeChecked();
  await page.getByRole('link', { name: 'Skip for now' }).click();
  await expect(page).toHaveURL(/#\/home$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Samira');
});

for (const theme of ['light', 'dark']) {
  test(`quiz, result, five homes and modes pass axe in ${theme}`, async ({ page }) => {
    test.setTimeout(90_000);
    await seed(page, { theme, motion: 'off', onboarded: true });
    await page.goto('/#/setup');
    await scan(page, 'question');
    await page.getByRole('radio').nth(0).click();
    await scan(page, 'question with preview');
    await next(page).click();
    for (let q = 2; q <= 10; q++) {
      await page.getByRole('radio').nth(0).click();
      await next(page).click();
    }
    await expect(page.getByRole('button', { name: 'Open my Home' })).toBeVisible();
    await scan(page, 'result');
    for (const mode of styles) {
      await page.goto('/#/style');
      await page.locator(`[role=radio][value=${mode}]`).click();
      await scan(page, `modes ${mode}`);
      await page.getByRole('link', { name: 'See my Home' }).click();
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.getByRole('main').getByRole('link', { name: 'New project' }).first()).toBeVisible();
      await scan(page, `home ${mode}`);
    }
  });
}

test('visual filters, organizer guidance and placing an idea', async ({ page }) => {
  await seed(page, { mode: 'visual', motion: 'full', onboarded: true });
  await page.goto('/#/home');
  await page.getByRole('button', { name: 'Waiting', exact: true }).click();
  await expect(page.getByText('No projects in this group.')).toBeVisible();
  await page.getByRole('button', { name: 'Show all projects' }).click();
  await expect(page.getByRole('region', { name: 'Projects' }).getByRole('progressbar')).toHaveCount(3);

  await page.goto('/#/style');
  await page.getByRole('radio', { name: /Gentle Organizer/ }).click();
  await page.getByRole('link', { name: 'See my Home' }).click();
  await page.getByRole('button', { name: 'What should I do next?' }).click();
  await expect(page.getByRole('dialog')).toContainText('Start with “Pick the launch headline” in Position.');
  await page.keyboard.press('Escape');

  await page.goto('/#/style');
  await page.getByRole('radio', { name: /Branching Thinker/ }).click();
  await page.getByRole('link', { name: 'See my Home' }).click();
  const place = page.getByRole('button', { name: 'Add to a canvas' });
  await expect(place).toHaveCount(3);
  await place.first().click();
  await page.getByRole('button', { name: 'Add to this canvas' }).click();
  await expect(page).toHaveURL(/project\/ledgerly\/canvas/);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('svaa.v2')!).state);
  expect(stored.thoughts.filter((t: { moved: boolean }) => t.moved)).toHaveLength(1);
});

test('every home layout fits 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await seed(page, { motion: 'off', onboarded: true });
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth);
  await page.goto('/#/setup');
  await page.getByRole('radio').nth(0).click();
  expect(await wide(), 'setup').toBeLessThanOrEqual(320);
  for (const mode of styles) {
    await page.goto('/#/style');
    await page.locator(`[role=radio][value=${mode}]`).click();
    expect(await wide(), 'modes').toBeLessThanOrEqual(320);
    await page.getByRole('link', { name: 'See my Home' }).click();
    await expect(page.getByRole('main').getByRole('link', { name: 'New project' }).first()).toBeVisible();
    expect(await wide(), mode).toBeLessThanOrEqual(320);
  }
});
