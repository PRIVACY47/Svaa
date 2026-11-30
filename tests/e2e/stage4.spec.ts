import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const CANVAS = '/#/project/aster/canvas';
let errors: string[];

test.beforeEach(({ page }) => {
  errors = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|WebGL/.test(m.text()) && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
});
test.afterEach(() => expect(errors).toEqual([]));

async function scan(page: Page, label: string) {
  const result = await new AxeBuilder({ page }).withTags(tags).analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`), label).toEqual([]);
}
const seed = (page: Page, state: Record<string, unknown> = {}) =>
  page.addInitScript((s) => {
    if (!localStorage.getItem('svaa.v2')) localStorage.setItem('svaa.v2', JSON.stringify({ state: s, version: 0 }));
  }, { onboarded: true, motion: 'off', ...state });
const aster = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('svaa.v2')!).state.projects.find((p: { id: string }) => p.id === 'aster'));
const card = (page: Page, title: string) => page.locator('.paper', { has: page.getByRole('heading', { name: title, exact: true }) });
const tool = (page: Page, name: string) => page.getByRole('toolbar', { name: 'Canvas tools' }).getByRole('button', { name, exact: true });

test('adds, edits, connects, deletes and restores cards', async ({ page }) => {
  await seed(page);
  await page.goto(CANVAS);
  await expect(card(page, 'The studio brief')).toBeVisible();
  await tool(page, 'Add note').click();
  await expect(page.getByLabel('Card title')).toBeFocused();
  await page.keyboard.type('Fresh note');
  await page.keyboard.press('Escape');
  // The full form is still there for the less common settings.
  await page.getByRole('button', { name: 'Edit Fresh note' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel(/^Content/).fill('Some detail');
  await dialog.getByLabel('The studio brief').check();
  await dialog.getByRole('button', { name: 'Save changes' }).click();
  await expect(card(page, 'Fresh note')).toBeVisible();
  let p = await aster(page);
  const id = p.nodes[1].find((c: { title: string }) => c.title === 'Fresh note').id;
  expect(p.relationships[1].some((e: string[]) => e.includes(id) && e.includes('brief'))).toBe(true);

  await page.getByRole('button', { name: 'Edit Fresh note' }).click();
  await dialog.getByLabel('Title').fill('Renamed note');
  await dialog.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('button', { name: 'Edit Renamed note' }).click();
  await dialog.getByRole('button', { name: 'Delete card' }).click();
  await expect(card(page, 'Renamed note')).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(card(page, 'Renamed note')).toBeVisible();

  await tool(page, 'Connect').click();
  await card(page, 'Which story leads?').locator('h3').click();
  await card(page, 'Homepage story').locator('h3').click();
  p = await aster(page);
  expect(p.relationships[1].some((e: string[]) => e.includes('decision') && e.includes('narrative'))).toBe(true);
});

test('moves cards by keyboard and by dragging', async ({ page }) => {
  await seed(page);
  await page.goto(CANVAS);
  const node = page.locator('.react-flow__node[data-id=brief]');
  await expect(node).toBeVisible();
  await node.focus();
  await page.keyboard.press('Enter');
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await aster(page)).nodes[1].find((c: { id: string }) => c.id === 'brief').x).toBeGreaterThan(48);
  const before = (await aster(page)).nodes[1].find((c: { id: string }) => c.id === 'identity');
  // Fit first: dragging a card that touches the edge also pans the canvas, which hides the movement.
  await page.getByRole('toolbar', { name: 'Zoom' }).getByRole('button', { name: /^Fit to screen/ }).click();
  await page.waitForTimeout(300);
  const box = (await card(page, 'Identity study').locator('h3').boundingBox())!;
  await page.mouse.move(box.x + 5, box.y + 5);
  await page.mouse.down();
  await page.mouse.move(box.x + 85, box.y + 65, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => (await aster(page)).nodes[1].find((c: { id: string }) => c.id === 'identity').y).toBeGreaterThan(before.y);
});

test('sketches, undoes, zooms and attaches files', async ({ page }) => {
  await seed(page);
  await page.goto(CANVAS);
  await expect(card(page, 'The studio brief')).toBeVisible();
  await tool(page, 'Pen').click();
  const sheet = page.getByRole('application', { name: 'Sketch area' });
  await sheet.evaluate((e) => e.scrollIntoView({ block: 'center' })); // clear of the sticky top bar
  const area = (await sheet.boundingBox())!;
  await page.mouse.move(area.x + 40, area.y + 40);
  await page.mouse.down();
  await page.mouse.move(area.x + 140, area.y + 90, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator('.ink polyline')).toHaveCount(1);
  expect((await aster(page)).drawings[1]).toHaveLength(1);
  await tool(page, 'Undo stroke').click();
  await expect(page.locator('.ink polyline')).toHaveCount(0);
  await tool(page, 'Select').click();

  const zoom = () => page.locator('.react-flow__viewport').getAttribute('style');
  const start = await zoom();
  await page.getByRole('toolbar', { name: 'Zoom' }).getByRole('button', { name: 'Zoom out' }).click();
  await expect.poll(zoom).not.toBe(start);

  await page.getByTestId('canvas-files').setInputFiles({ name: 'plan.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') });
  await expect(card(page, 'plan.pdf')).toBeVisible();
  expect((await aster(page)).files[0][0]).toBe('plan.pdf');
});

test('completion carries across all four views; phases can be edited', async ({ page }) => {
  await seed(page, { motion: 'full' });
  await page.goto(CANVAS);
  const step = () => page.getByRole('checkbox', { name: 'Choose the lead case study' }).first();
  await expect(page.locator('.paper').first()).toBeVisible();
  await step().check();
  for (const view of ['Mind map', 'Checklist', 'Document', 'Canvas']) {
    await page.getByRole('button', { name: view, exact: true }).click();
    await expect(step()).toBeChecked();
  }
  await expect(page.getByRole('navigation', { name: 'Phases' }).getByRole('button', { name: /Shape/ })).toContainText('1/2');

  await page.getByRole('button', { name: 'Checklist', exact: true }).click();
  await page.getByRole('button', { name: 'Edit steps' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Add a step').fill('A new action');
  await dialog.getByRole('button', { name: 'Save steps' }).click();
  await expect(page.getByRole('checkbox', { name: 'A new action' })).toBeVisible();

  await page.getByRole('button', { name: 'Edit phases' }).click();
  await dialog.getByLabel('Phase 2').fill('Discover');
  await dialog.getByRole('button', { name: 'Save phases' }).click();
  await expect(dialog.getByRole('alert')).toBeVisible();
  await dialog.getByLabel('Phase 2').fill('Define');
  await dialog.getByRole('button', { name: '+ Add phase' }).click();
  await dialog.getByLabel('Phase 5').fill('Aftercare');
  await dialog.getByRole('button', { name: 'Save phases' }).click();
  await expect(page.getByRole('navigation', { name: 'Phases' }).getByRole('listitem')).toHaveCount(5);
  await expect(page.getByRole('checkbox', { name: 'A new action' })).toBeVisible();
});

test('assistant answers, links to sources, records a decision and briefs a teammate', async ({ page }) => {
  await seed(page);
  await page.goto(CANVAS);
  await page.getByRole('button', { name: 'Ask AI' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'What should I do next?' }).click();
  await expect(dialog.getByRole('log')).toContainText('Start with “Choose the lead case study” in Shape.');
  await dialog.getByRole('log').getByRole('button').first().click();
  await expect(page).toHaveURL(/view=checklist/);
  await expect(page.getByRole('checkbox', { name: 'Choose the lead case study' })).toBeFocused();

  await page.getByRole('button', { name: 'Ask AI' }).click();
  await dialog.getByLabel('Your question').fill('find Identity explorations.pdf');
  await dialog.getByRole('button', { name: 'Ask', exact: true }).click();
  await dialog.getByRole('log').getByRole('button', { name: /canvas|\// }).last().click();
  await expect(page.locator('.highlight')).toBeFocused();

  await page.getByRole('button', { name: 'Ask AI' }).click();
  await dialog.getByRole('button', { name: '+ Record a decision' }).click();
  await expect(dialog.getByLabel('Type')).toHaveValue('decision');
  await dialog.getByLabel('Title').fill('Decision: lead with Field Supply');
  await dialog.getByLabel(/^Content/).fill('It shows the clearest change.');
  await dialog.getByRole('button', { name: 'Add card' }).click();
  await page.getByRole('button', { name: 'Ask AI' }).click();
  await dialog.getByRole('tab', { name: 'Teammate catch-up' }).click();
  await expect(dialog).toContainText('Decision: lead with Field Supply');
});

test('share, library, projects, people and old links', async ({ page }) => {
  await seed(page);
  await page.goto(CANVAS);
  await page.getByRole('button', { name: 'Share' }).click();
  const dialog = page.getByRole('dialog');
  const toggle = dialog.getByRole('switch', { name: 'Enable a view-only link' });
  await toggle.click();
  await expect(toggle).toBeChecked();
  await expect(dialog.getByLabel('Preview link')).toHaveValue('svaa.app/preview/aster');
  await page.keyboard.press('Escape');

  await page.getByRole('link', { name: 'Library' }).click();
  await page.locator('input[type=file]').setInputFiles({ name: 'new.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
  await page.getByRole('button', { name: 'Preview new.txt' }).click();
  await expect(dialog).toContainText('does not open file contents');
  await page.keyboard.press('Escape');

  await page.goto('/#/projects');
  const items = page.getByRole('list', { name: 'Projects' }).getByRole('listitem');
  await expect(items).toHaveCount(3);
  await page.getByRole('button', { name: 'Writing' }).click();
  await expect(items).toHaveCount(1);
  await page.getByRole('button', { name: 'All projects' }).click();
  await page.getByRole('searchbox', { name: 'Find a project' }).fill('beta');
  await expect(items).toHaveCount(1);
  await page.getByRole('button', { name: 'List', exact: true }).click();

  await page.goto('/#/people');
  await page.getByRole('button', { name: '+ Invite someone' }).click();
  await dialog.getByLabel('Email address').fill('teammate@example.com');
  await dialog.getByRole('button', { name: 'Preview invitation' }).click();
  await expect(page.getByText('No email was sent to teammate@example.com.')).toBeVisible();
  await page.getByRole('button', { name: 'Open teammate catch-up →' }).click();
  await expect(dialog.getByRole('tab', { name: 'Teammate catch-up' })).toHaveAttribute('aria-selected', 'true');

  await page.goto('/#/project/aster/steps');
  await expect(page).toHaveURL(/view=checklist/);
});

test('canvas grid can be hidden', async ({ page }) => {
  await seed(page);
  await page.goto(CANVAS);
  await expect(page.locator('.react-flow__background')).toHaveCount(1);
  await page.goto('/#/settings');
  await page.getByRole('radio', { name: 'Hidden' }).click();
  await page.goto(CANVAS);
  await expect(page.locator('.paper').first()).toBeVisible();
  await expect(page.locator('.react-flow__background')).toHaveCount(0);
});

for (const theme of ['light', 'dark']) {
  test(`workspace, assistant, dialogs, library, projects and people pass axe in ${theme}`, async ({ page }) => {
    test.setTimeout(90_000);
    await seed(page, { theme });
    await page.goto(CANVAS);
    await expect(page.locator('.paper').first()).toBeVisible();
    await scan(page, 'canvas');
    for (const view of ['Mind map', 'Checklist', 'Document']) {
      await page.getByRole('button', { name: view, exact: true }).click();
      await scan(page, view);
    }
    for (const [name, label] of [['Share', 'share'], ['Edit The studio brief', 'card form'], ['Edit phases', 'phases']]) {
      await page.getByRole('button', { name }).click();
      await scan(page, label);
      await page.keyboard.press('Escape');
    }
    await page.getByRole('button', { name: 'Ask AI' }).click();
    await page.getByRole('button', { name: 'What has been decided?' }).click();
    await scan(page, 'ask');
    await page.getByRole('tab', { name: 'Teammate catch-up' }).click();
    await scan(page, 'catch-up');
    for (const path of ['/#/project/aster/library', '/#/projects', '/#/people']) {
      await page.goto(path);
      await expect(page.locator('h1')).toBeVisible();
      await scan(page, path);
    }
  });
}

test('workspace screens fit 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await seed(page);
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth);
  for (const path of [CANVAS, '/#/project/aster/canvas?view=map', '/#/project/aster/canvas?view=checklist', '/#/project/aster/library', '/#/projects', '/#/people']) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    expect(await wide(), path).toBeLessThanOrEqual(320);
  }
});
