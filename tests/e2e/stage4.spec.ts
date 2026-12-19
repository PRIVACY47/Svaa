import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const CANVAS = '/#/project/ledgerly/canvas';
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
const ledgerly = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('svaa.v2')!).state.projects.find((p: { id: string }) => p.id === 'ledgerly'));
const card = (page: Page, title: string) => page.locator('.paper', { has: page.getByRole('heading', { name: title, exact: true }) });
const tool = (page: Page, name: string) => page.getByRole('toolbar', { name: 'Canvas tools' }).getByRole('button', { name, exact: true });

test('adds, edits, connects, deletes and restores cards', async ({ page }) => {
  await seed(page);
  await page.goto(CANVAS);
  await expect(card(page, 'Founder call, Tuesday')).toBeVisible();
  await tool(page, 'Add note').click();
  await expect(page.getByLabel('Card title')).toBeFocused();
  await page.keyboard.type('Fresh note');
  await page.keyboard.press('Escape');
  // The full form is still there for the less common settings.
  await page.getByRole('button', { name: 'Edit Fresh note' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel(/^Content/).fill('Some detail');
  await dialog.getByLabel('Founder call, Tuesday').check();
  await dialog.getByRole('button', { name: 'Save changes' }).click();
  await expect(card(page, 'Fresh note')).toBeVisible();
  let p = await ledgerly(page);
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
  await card(page, 'Which headline leads?').locator('h3').click();
  await card(page, 'Launch page').locator('h3').click();
  p = await ledgerly(page);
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
  await expect.poll(async () => (await ledgerly(page)).nodes[1].find((c: { id: string }) => c.id === 'brief').x).toBeGreaterThan(48);
  const before = (await ledgerly(page)).nodes[1].find((c: { id: string }) => c.id === 'identity');
  // Fit first: dragging a card that touches the edge also pans the canvas, which hides the movement.
  await page.getByRole('toolbar', { name: 'Zoom' }).getByRole('button', { name: /^Fit to screen/ }).click();
  await page.waitForTimeout(300);
  const box = (await card(page, 'Launch page look').locator('h3').boundingBox())!;
  await page.mouse.move(box.x + 5, box.y + 5);
  await page.mouse.down();
  await page.mouse.move(box.x + 85, box.y + 65, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => (await ledgerly(page)).nodes[1].find((c: { id: string }) => c.id === 'identity').y).toBeGreaterThan(before.y);
});

test('sketches, undoes, zooms and attaches files', async ({ page }) => {
  await seed(page);
  await page.goto(CANVAS);
  await expect(card(page, 'Founder call, Tuesday')).toBeVisible();
  await tool(page, 'Pen').click();
  const sheet = page.getByRole('application', { name: 'Sketch area' });
  await sheet.evaluate((e) => e.scrollIntoView({ block: 'center' })); // clear of the sticky top bar
  const area = (await sheet.boundingBox())!;
  await page.mouse.move(area.x + 40, area.y + 40);
  await page.mouse.down();
  await page.mouse.move(area.x + 140, area.y + 90, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator('.ink polyline')).toHaveCount(1);
  expect((await ledgerly(page)).drawings[1]).toHaveLength(1);
  await tool(page, 'Undo stroke').click();
  await expect(page.locator('.ink polyline')).toHaveCount(0);
  await tool(page, 'Select').click();

  const zoom = () => page.locator('.react-flow__viewport').getAttribute('style');
  const start = await zoom();
  await page.getByRole('toolbar', { name: 'Zoom' }).getByRole('button', { name: 'Zoom out' }).click();
  await expect.poll(zoom).not.toBe(start);

  await page.getByTestId('canvas-files').setInputFiles({ name: 'plan.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') });
  await expect(card(page, 'plan.pdf')).toBeVisible();
  expect((await ledgerly(page)).files[0][0]).toBe('plan.pdf');
});

test('completion carries across all four views; phases can be edited', async ({ page }) => {
  await seed(page, { motion: 'full' });
  await page.goto(CANVAS);
  const step = () => page.getByRole('checkbox', { name: 'Pick the launch headline' }).first();
  await expect(page.locator('.paper').first()).toBeVisible();
  await step().check();
  for (const view of ['Steps', 'Document', 'Canvas']) {
    await page.getByRole('button', { name: view, exact: true }).click();
    await expect(step()).toBeChecked();
  }
  // The mind map shows it ticked off under the phase's next steps.
  await page.getByRole('button', { name: 'Mind map', exact: true }).click();
  await page.getByRole('button', { name: /^Expand Next steps/ }).click();
  await expect(page.getByRole('button', { name: /Pick the launch headline \(done\)/ })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Phases' }).getByRole('button', { name: /Position/ })).toContainText('1/2');

  await page.getByRole('button', { name: 'Steps', exact: true }).click();
  await page.getByRole('button', { name: 'Rename steps' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Add a step').fill('A new action');
  await dialog.getByRole('button', { name: 'Save steps' }).click();
  await expect(page.getByRole('checkbox', { name: 'A new action' })).toBeVisible();

  await page.getByRole('button', { name: 'Edit phases' }).click();
  await dialog.getByLabel('Phase 2').fill('Research');
  await dialog.getByRole('button', { name: 'Save phases' }).click();
  await expect(dialog.getByRole('alert')).toBeVisible();
  await dialog.getByLabel('Phase 2').fill('Define');
  await dialog.getByRole('button', { name: 'Add phase' }).click();
  await dialog.getByLabel('Phase 5').fill('Aftercare');
  await dialog.getByRole('button', { name: 'Save phases' }).click();
  await expect(page.getByRole('navigation', { name: 'Phases' }).getByRole('listitem')).toHaveCount(5);
  await expect(page.getByRole('checkbox', { name: 'A new action' })).toBeVisible();
});

test('Svaa AI is always there: it answers, links to sources, records a decision and briefs a teammate', async ({ page }) => {
  await seed(page);
  await page.goto(CANVAS);
  // The dock is on screen without asking; asking from it opens the panel beside the work.
  await page.getByLabel('Ask Svaa about this project').fill('What should I do next?');
  await page.getByLabel('Ask Svaa about this project').press('Enter');
  const panel = page.getByRole('complementary', { name: 'Svaa AI' });
  await expect(panel.getByRole('log')).toContainText('Start with “Pick the launch headline” in Position.');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await panel.locator('.message-ai').getByRole('button').first().click();
  await expect(page).toHaveURL(/view=checklist/);
  await expect(page.getByRole('checkbox', { name: 'Pick the launch headline' })).toBeFocused();
  await expect(panel).toBeVisible(); // it stays open while you work

  await panel.getByLabel('Your question').fill('find competitor-pages.pdf');
  await panel.getByRole('button', { name: 'Ask', exact: true }).click();
  await panel.locator('.message-ai').last().getByRole('button', { name: /canvas|\// }).last().click();
  await expect(page.locator('.highlight')).toBeFocused();

  await panel.getByRole('button', { name: 'Record a decision' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Type')).toHaveValue('decision');
  await dialog.getByLabel('Title').fill('Decision: lead with late payments');
  await dialog.getByLabel(/^Content/).fill('It shows the clearest change.');
  await dialog.getByRole('button', { name: 'Add card' }).click();
  await panel.getByRole('tab', { name: 'Catch-up' }).click();
  await expect(panel).toContainText('Decision: lead with late payments');
  await panel.getByRole('button', { name: 'Close Svaa AI' }).click();
  await expect(page.getByLabel('Ask Svaa about this project')).toBeFocused();
});

test('steps can be broken into optional sub-steps', async ({ page }) => {
  await seed(page);
  await page.goto('/#/project/ledgerly/canvas?view=checklist');
  await page.getByRole('button', { name: 'Break down Pick the launch headline' }).click();
  const sub = page.getByLabel('Add a sub-step to Pick the launch headline');
  await expect(sub).toBeFocused();
  await sub.fill('Shortlist three headlines');
  await sub.press('Enter');
  await sub.fill('Test them with two customers');
  await sub.press('Enter');
  await page.getByRole('checkbox', { name: 'Shortlist three headlines' }).check();
  await expect(page.getByText('1 of 2 sub-steps done')).toHaveCount(1);
  const saved = (await ledgerly(page)).steps.find((s: { name: string }) => s.name === 'Pick the launch headline');
  expect(saved.subs).toEqual([{ name: 'Shortlist three headlines', done: true }, { name: 'Test them with two customers', done: false }]);

  // They show on the canvas's next-steps card too.
  await page.getByRole('button', { name: 'Canvas', exact: true }).click();
  await expect(page.getByRole('checkbox', { name: 'Test them with two customers' })).toBeVisible();

  await page.getByRole('button', { name: 'Steps', exact: true }).click();
  await page.getByRole('button', { name: 'Remove sub-step Test them with two customers' }).click();
  await expect(page.getByRole('checkbox', { name: 'Test them with two customers' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.getByRole('checkbox', { name: 'Test them with two customers' })).toBeVisible();

  await page.getByLabel('Add a step to Position').fill('Write the headline promise');
  await page.getByLabel('Add a step to Position').press('Enter');
  await expect(page.getByRole('checkbox', { name: 'Write the headline promise' })).toBeVisible();
});

test('the mind map opens and closes branches, and asks Svaa about a topic', async ({ page }) => {
  await seed(page);
  await page.goto('/#/project/ledgerly/canvas?view=map');
  const map = page.getByRole('list', { name: 'Mind map of Ledgerly launch' });
  await expect(map.getByRole('button', { name: 'Founder call, Tuesday' })).toBeVisible(); // the current phase starts open
  await expect(map.getByRole('button', { name: 'storyboard-v2.jpg' })).toHaveCount(0);
  await page.getByRole('button', { name: /^Expand Create/ }).click();
  await expect(map.getByRole('button', { name: /storyboard-v2/ }).first()).toBeVisible();
  await page.getByRole('button', { name: /^Collapse Create/ }).click();
  await page.getByRole('button', { name: 'Expand all' }).click();
  await expect(map.getByRole('button', { name: 'Headline and promise' })).toBeVisible();

  await map.getByRole('button', { name: 'Founder call, Tuesday' }).click();
  const panel = page.getByRole('complementary', { name: 'Svaa AI' });
  await expect(panel.getByRole('log')).toContainText('Rohan wants the launch to feel calm');
  await map.getByRole('button', { name: 'Launch', exact: true }).click();
  await expect(panel.getByRole('log')).toContainText('Launch is phase 4 of 4.');
});

test('share, library, projects, people and old links', async ({ page }) => {
  await seed(page);
  await page.goto(CANVAS);
  await page.getByRole('button', { name: 'Share' }).click();
  const dialog = page.getByRole('dialog');
  const toggle = dialog.getByRole('switch', { name: 'Enable a view-only link' });
  await toggle.click();
  await expect(toggle).toBeChecked();
  await expect(dialog.getByLabel('Preview link')).toHaveValue('svaa.app/preview/ledgerly');
  await page.keyboard.press('Escape');

  await page.getByRole('link', { name: 'Library' }).click();
  await page.locator('input[type=file]').setInputFiles({ name: 'new.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
  await page.getByRole('button', { name: 'Preview new.txt' }).click();
  await expect(dialog).toContainText('does not open file contents');
  await page.keyboard.press('Escape');

  await page.goto('/#/projects');
  const items = page.getByRole('list', { name: 'Projects' }).getByRole('listitem');
  await expect(items).toHaveCount(3);
  await page.getByRole('button', { name: 'Speaking' }).click();
  await expect(items).toHaveCount(1);
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Find a project' }).fill('credit');
  await expect(items).toHaveCount(1);
  await page.getByRole('button', { name: 'List', exact: true }).click();

  await page.goto('/#/people');
  await page.getByRole('button', { name: 'Invite someone' }).click();
  await dialog.getByLabel('Email address').fill('teammate@example.com');
  await dialog.getByRole('button', { name: 'Preview invitation' }).click();
  await expect(page.getByText('No email was sent to teammate@example.com.')).toBeVisible();
  await page.getByRole('button', { name: 'Open the catch-up' }).click();
  await expect(page.getByRole('complementary', { name: 'Svaa AI' }).getByRole('tab', { name: 'Catch-up' })).toHaveAttribute('aria-selected', 'true');

  await page.goto('/#/project/ledgerly/steps');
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
    // A laptop-height screen. On shorter ones the board starts at its top and the lower cards wait
    // beneath the floating Svaa AI bar until you scroll, which axe reads as covered targets.
    await page.setViewportSize({ width: 1280, height: 900 });
    await seed(page, { theme });
    await page.goto(CANVAS);
    await expect(page.locator('.paper').first()).toBeVisible();
    await scan(page, 'canvas');
    for (const view of ['Mind map', 'Steps', 'Document']) {
      await page.getByRole('button', { name: view, exact: true }).click();
      await scan(page, view);
    }
    for (const [name, label] of [['Share', 'share'], ['Edit Founder call, Tuesday', 'card form'], ['Edit phases', 'phases']]) {
      await page.getByRole('button', { name }).click();
      await scan(page, label);
      await page.keyboard.press('Escape');
    }
    await page.getByRole('button', { name: 'Svaa AI', exact: true }).click();
    await page.getByRole('button', { name: 'What has been decided?' }).click();
    await scan(page, 'ask');
    await page.getByRole('tab', { name: 'Catch-up' }).click();
    await scan(page, 'catch-up');
    for (const path of ['/#/project/ledgerly/library', '/#/projects', '/#/people']) {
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
  for (const path of [CANVAS, '/#/project/ledgerly/canvas?view=map', '/#/project/ledgerly/canvas?view=checklist', '/#/project/ledgerly/library', '/#/projects', '/#/people']) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    expect(await wide(), path).toBeLessThanOrEqual(320);
  }
});
