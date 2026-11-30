import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const PNG = readFileSync('public/svaa.png'); // a real image, so a thumbnail can be made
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
  }, { onboarded: true, ...state });
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('svaa.v2')!).state);

for (const motion of ['full', 'off']) {
  test(`creates a project end to end, motion ${motion}`, async ({ page }) => {
    await seed(page, { motion });
    await page.goto('/#/home');
    await page.getByRole('link', { name: 'New project' }).click();
    const open = page.getByRole('button', { name: 'Open project canvas →' });
    await expect(page.getByRole('button', { name: 'Open blank canvas →' })).toBeEnabled();

    await page.getByRole('button', { name: 'Generate with AI' }).click();
    await expect(page.getByRole('alert')).toHaveText('Give your project a name');
    await expect(page.getByLabel('Project name')).toBeFocused();

    await page.getByLabel('Project name').fill('Founders letter');
    await page.getByLabel(/Notes and links/).fill('interview notes https://example.com/a');
    await page.locator('input[type=file]').setInputFiles([
      { name: 'brief.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') },
      { name: 'dot.png', mimeType: 'image/png', buffer: PNG },
      { name: 'extra.txt', mimeType: 'text/plain', buffer: Buffer.from('y') },
    ]);
    const files = page.getByRole('list', { name: 'Attached files' }).getByRole('listitem');
    await expect(files).toHaveCount(3);
    await page.getByRole('button', { name: 'Remove extra.txt' }).click();
    await expect(files).toHaveCount(2);
    await page.getByRole('checkbox').first().check();

    await page.getByRole('button', { name: 'Generate with AI' }).click();
    await expect(page.getByLabel('Phase 1 name')).toHaveValue('Collect');
    await expect(page.getByLabel('Phase 1 next step')).toHaveValue('Review brief.pdf and the other references');

    await page.getByRole('button', { name: 'Move phase 2 up' }).click();
    await expect(page.getByLabel('Phase 1 name')).toHaveValue('Choose angle');
    await page.getByRole('button', { name: 'Move phase 1 down' }).click();
    await page.getByRole('button', { name: 'Remove phase 4' }).click();
    await expect(page.getByLabel('Phase 4 name')).toHaveCount(0);
    await page.getByRole('button', { name: 'Undo remove' }).click();
    await expect(page.getByLabel('Phase 4 name')).toHaveValue('Publish');

    await page.getByRole('button', { name: 'Add phase' }).click();
    await page.getByLabel('Phase 5 name').fill('collect');
    await page.getByLabel('Phase 5 next step').fill('Again');
    await open.click();
    await expect(page.getByRole('alert')).toHaveText('Give each phase a distinct name');
    await page.getByLabel('Phase 5 name').fill('Follow up');

    // The draft survives a visit elsewhere.
    await page.getByRole('navigation', { name: 'Workspace' }).getByRole('link', { name: 'Ideas' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Your ideas' })).toBeVisible(); // let the screen load first
    await page.goBack();
    await expect(page.getByLabel('Phase 5 name')).toHaveValue('Follow up');

    await open.click();
    await expect(page).toHaveURL(/project\/founders-letter\/canvas/);
    await expect(page.getByRole('heading', { level: 1, name: 'Founders letter' })).toBeVisible();
    for (const text of ['Starting context', 'https://example.com/a', 'brief.pdf']) {
      await expect(page.getByRole('heading', { level: 3, name: text })).toBeVisible();
    }
    await expect(page.getByRole('img', { name: 'dot.png' })).toBeVisible();
    await expect(page.locator('.flying')).toHaveCount(0);

    await page.reload();
    const state = await saved(page);
    expect(state.projects[0].stages.map((s: { name: string }) => s.name)).toEqual(['Collect', 'Choose angle', 'Draft', 'Publish', 'Follow up']);
    expect(state.thoughts.filter((t: { moved: boolean }) => t.moved)).toHaveLength(1);
  });
}

test('captures ideas, filters them, links one and opens its card', async ({ page }) => {
  await seed(page, { motion: 'full' });
  await page.goto('/#/thoughts');
  await page.getByLabel('What’s on your mind?').fill('A brand new angle. With detail.');
  await page.getByRole('button', { name: 'Save idea' }).click();
  const list = page.getByRole('list', { name: 'Ideas' }).getByRole('listitem');
  await expect(list).toHaveCount(5);

  await page.getByRole('button', { name: 'Voice note' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Save idea' })).toBeDisabled();
  await dialog.getByRole('button', { name: 'Start recording' }).click();
  await dialog.getByRole('button', { name: 'Stop recording' }).click();
  await dialog.getByRole('button', { name: 'Save idea' }).click();
  await expect(list).toHaveCount(6);

  await page.getByRole('button', { name: 'Linked', exact: true }).click();
  await expect(page.getByText('No ideas here yet.')).toBeVisible();
  await page.getByRole('button', { name: 'Inbox', exact: true }).click();
  await list.filter({ hasText: 'A brand new angle' }).getByRole('button', { name: 'Add to canvas' }).click();
  await page.getByRole('dialog').getByLabel('Phase').selectOption('2');
  await page.getByRole('button', { name: 'Add to this canvas →' }).click();
  await expect(page.locator('.highlight h3')).toHaveText('A brand new angle');
  await expect(page.locator('.highlight')).toBeFocused();
  await expect(page.locator('.flying')).toHaveCount(0);

  await page.goto('/#/thoughts');
  await page.getByRole('button', { name: 'Linked', exact: true }).click();
  await page.getByRole('link', { name: /Open in Aster Studio relaunch/ }).click();
  await expect(page.locator('.highlight h3')).toHaveText('A brand new angle');
});

test('starts a project from an idea', async ({ page }) => {
  await seed(page, { motion: 'off' });
  await page.goto('/#/thoughts');
  await page.getByRole('button', { name: 'Add to canvas' }).first().click();
  await page.getByRole('button', { name: 'Create a new project' }).click();
  await expect(page.getByLabel('Project name')).toHaveValue('What if onboarding asked “what helps you');
  await expect(page.getByRole('checkbox').first()).toBeChecked();
});

for (const theme of ['light', 'dark']) {
  test(`new project, ideas and preview pass axe in ${theme}`, async ({ page }) => {
    await seed(page, { theme, motion: 'off' });
    await page.goto('/#/new');
    await scan(page, 'empty form');
    await page.getByLabel('Project name').fill('Scan me');
    await page.getByRole('checkbox').first().check();
    await page.locator('input[type=file]').setInputFiles({ name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') });
    await page.getByRole('button', { name: 'Generate with AI' }).click();
    await page.getByRole('button', { name: 'Add phase' }).click();
    await page.getByLabel(/Phase \d+ next step/).last().fill('A step with no phase');
    await page.getByRole('button', { name: 'Open project canvas →' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await scan(page, 'plan with error');
    await page.goto('/#/thoughts');
    await scan(page, 'ideas');
    await page.getByRole('button', { name: 'Voice note' }).click();
    await scan(page, 'voice');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Add to canvas' }).first().click();
    await scan(page, 'add to canvas');
    await page.getByRole('button', { name: 'Add to this canvas →' }).click();
    await expect(page.locator('.highlight')).toBeVisible();
    await scan(page, 'preview');
  });
}

test('new project and ideas fit 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await seed(page, { motion: 'off' });
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth);
  await page.goto('/#/new');
  await page.getByLabel('Project name').fill('A very long project name that keeps going');
  await page.locator('input[type=file]').setInputFiles({ name: 'a-really-long-file-name-without-any-spaces-at-all-final-version.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') });
  await page.getByRole('button', { name: 'Generate with AI' }).click();
  expect(await wide(), 'new').toBeLessThanOrEqual(320);
  await page.getByRole('button', { name: 'Open project canvas →' }).click();
  await expect(page.locator('.paper').first()).toBeVisible();
  expect(await wide(), 'preview').toBeLessThanOrEqual(320);
  await page.goto('/#/thoughts');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('ideas');
  expect(await wide(), 'ideas').toBeLessThanOrEqual(320);
});
