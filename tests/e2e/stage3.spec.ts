import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// New projects in three short steps, and the idea inbox.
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
const next = (page: Page) => page.getByRole('button', { name: 'Continue' }).click();

for (const motion of ['full', 'off']) {
  test(`creates a project in three steps, motion ${motion}`, async ({ page }) => {
    await seed(page, { motion });
    await page.goto('/#/home');
    await page.getByRole('main').getByRole('link', { name: 'New project' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'What are you starting?' })).toBeVisible();

    await next(page);
    await expect(page.getByRole('alert')).toHaveText('Give your project a name');
    await expect(page.getByLabel('Project name')).toBeFocused();
    await page.getByLabel('Project name').fill('Founders letter');
    await page.getByLabel(/The brain dump/).fill('interview notes https://example.com/a');
    await next(page);

    await expect(page.getByRole('heading', { level: 1, name: 'Bring what you have' })).toBeFocused();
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
    await next(page);

    await expect(page.getByRole('heading', { level: 1, name: 'How should it start?' })).toBeFocused();
    await expect(page.getByRole('button', { name: 'Open blank canvas' })).toBeEnabled();
    await page.getByRole('radio', { name: /Suggest a structure/ }).click();
    await expect(page.getByLabel('Phase 1 name')).toHaveValue('Collect');
    await expect(page.getByLabel('Phase 1 first step')).toHaveValue('Review brief.pdf and the other references');

    await page.getByRole('button', { name: 'Move phase 2 up' }).click();
    await expect(page.getByLabel('Phase 1 name')).toHaveValue('Choose angle');
    await page.getByRole('button', { name: 'Move phase 1 down' }).click();
    await page.getByRole('button', { name: 'Remove phase 4' }).click();
    await expect(page.getByLabel('Phase 4 name')).toHaveCount(0);
    await page.getByRole('button', { name: 'Undo remove' }).click();
    await expect(page.getByLabel('Phase 4 name')).toHaveValue('Publish');

    await page.getByRole('button', { name: 'Add phase' }).click();
    await page.getByLabel('Phase 5 name').fill('collect');
    await page.getByLabel('Phase 5 first step').fill('Again');
    await page.getByRole('button', { name: 'Create project' }).click();
    await expect(page.getByRole('alert')).toHaveText('Give each phase a distinct name');
    await page.getByLabel('Phase 5 name').fill('Follow up');

    // The draft, and the step you were on, survive a visit elsewhere.
    await page.getByRole('navigation', { name: 'Workspace' }).getByRole('link', { name: 'Ideas' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Ideas' })).toBeVisible();
    await page.goBack();
    await expect(page.getByLabel('Phase 5 name')).toHaveValue('Follow up');

    await page.getByRole('button', { name: 'Create project' }).click();
    await expect(page).toHaveURL(/project\/founders-letter\/canvas/);
    await expect(page.getByRole('heading', { level: 1, name: 'Founders letter' })).toBeVisible();
    for (const text of ['Starting context', 'https://example.com/a', 'brief.pdf']) {
      await expect(page.getByRole('heading', { level: 3, name: text })).toBeVisible();
    }
    await expect(page.getByRole('img', { name: 'dot.png' })).toBeVisible();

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
  await expect(page.getByLabel('What’s on your mind?')).toHaveValue('');

  // Ctrl+Enter saves too, with a label if you pick one.
  await page.getByRole('radio', { name: 'LinkedIn post' }).click();
  await page.getByLabel('What’s on your mind?').fill('Saved from the keyboard');
  await page.getByLabel('What’s on your mind?').press('Control+Enter');
  await expect(list).toHaveCount(6);
  await expect(list.filter({ hasText: 'Saved from the keyboard' })).toContainText('LinkedIn post');

  await page.getByRole('button', { name: /^Linked/ }).click();
  await expect(page.getByText('No ideas here yet.')).toBeVisible();
  await page.getByRole('button', { name: /^Inbox/ }).click();
  await list.filter({ hasText: 'A brand new angle' }).getByRole('button', { name: 'Add to a canvas' }).click();
  await page.getByRole('dialog').getByLabel('Phase').selectOption('2');
  await page.getByRole('button', { name: 'Add to this canvas' }).click();
  await expect(page.locator('.highlight h3')).toHaveText('A brand new angle');
  await expect(page.locator('.highlight')).toBeFocused();

  await page.goto('/#/thoughts');
  await page.getByRole('button', { name: /^Linked/ }).click();
  await page.getByRole('link', { name: /Open in Ledgerly launch/ }).click();
  await expect(page.locator('.highlight h3')).toHaveText('A brand new angle');
});

test('capture is one shortcut away, from anywhere', async ({ page }) => {
  await seed(page, { motion: 'off' });
  await page.goto('/#/projects');
  await expect(page.locator('h1')).toBeVisible();
  await page.keyboard.press('Control+j');
  const dialog = page.getByRole('dialog', { name: 'Capture a thought' });
  await expect(dialog.getByLabel('What’s on your mind?')).toBeFocused();
  await expect(dialog.getByRole('button', { name: /Speak instead of typing/ })).toBeVisible();
  await dialog.getByLabel('What’s on your mind?').fill('Thought from the projects page');
  await dialog.getByRole('button', { name: 'Save idea' }).click();
  await expect(dialog).toHaveCount(0);
  expect((await saved(page)).thoughts[0].text).toBe('Thought from the projects page');
});

test('starts a project from an idea', async ({ page }) => {
  await seed(page, { motion: 'off' });
  await page.goto('/#/thoughts');
  await page.getByRole('button', { name: 'Add to a canvas' }).first().click();
  await page.getByRole('button', { name: 'Start a new project instead' }).click();
  await expect(page.getByLabel('Project name')).toHaveValue('Rohan on the call: “Nobody hates invoicing');
  await next(page);
  await expect(page.getByRole('checkbox').first()).toBeChecked();
});

for (const theme of ['light', 'dark']) {
  test(`new project, ideas and preview pass axe in ${theme}`, async ({ page }) => {
    test.setTimeout(60_000);
    // Laptop height, so no card sits beneath the floating Svaa AI bar when the canvas opens.
    await page.setViewportSize({ width: 1280, height: 900 });
    await seed(page, { theme, motion: 'off' });
    await page.goto('/#/new');
    await expect(page.locator('h1')).toBeVisible();
    await scan(page, 'step 1');
    await page.getByLabel('Project name').fill('Scan me');
    await next(page);
    await page.getByRole('checkbox').first().check();
    await page.locator('input[type=file]').setInputFiles({ name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') });
    await scan(page, 'step 2');
    await next(page);
    await page.getByRole('radio', { name: /Suggest a structure/ }).click();
    await page.getByRole('button', { name: 'Add phase' }).click();
    await page.getByLabel(/Phase \d+ first step/).last().fill('A step with no phase');
    await page.getByRole('button', { name: 'Create project' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await scan(page, 'plan with error');
    await page.goto('/#/thoughts');
    await expect(page.locator('h1')).toBeVisible();
    await scan(page, 'ideas');
    await page.getByRole('button', { name: 'Review my week' }).click();
    await scan(page, 'review');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Add to a canvas' }).first().click();
    await scan(page, 'add to canvas');
    await page.getByRole('button', { name: 'Add to this canvas' }).click();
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
  await next(page);
  await page.locator('input[type=file]').setInputFiles({ name: 'a-really-long-file-name-without-any-spaces-at-all-final-version.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') });
  expect(await wide(), 'material').toBeLessThanOrEqual(320);
  await next(page);
  await page.getByRole('radio', { name: /Suggest a structure/ }).click();
  expect(await wide(), 'phases').toBeLessThanOrEqual(320);
  await page.getByRole('button', { name: 'Create project' }).click();
  await expect(page.locator('.paper').first()).toBeVisible();
  expect(await wide(), 'canvas').toBeLessThanOrEqual(320);
  await page.goto('/#/thoughts');
  await expect(page.getByRole('heading', { level: 1, name: 'Ideas' })).toBeVisible();
  expect(await wide(), 'ideas').toBeLessThanOrEqual(320);
});
