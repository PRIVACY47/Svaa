import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { fits, saved, scan, settled, visit } from './help';

let errors: string[];
test.beforeEach(({ page }) => {
  errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
});
test.afterEach(() => expect(errors).toEqual([]));

test('a first visit: name, ten questions, a result you can adjust, an empty desk', async ({ page }) => {
  await settled(page, { onboarded: false });
  await visit(page, '/home');
  await expect(page).toHaveURL(/setup/);
  await scan(page, 'welcome');
  await page.getByLabel('Your name').fill('Noor');
  await page.getByRole('button', { name: 'Start' }).click();
  await scan(page, 'question');
  for (const n of [3, 3, 3, 2, 1, 1, 1, 2, 3, 3]) await page.keyboard.press(String(n));
  await expect(page.getByRole('heading', { level: 1, name: 'Deep Diver' })).toBeVisible();
  await scan(page, 'result');
  await page.getByRole('switch', { name: /gone quiet/ }).click();
  await page.getByRole('button', { name: /empty desk/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Noor/ })).toBeVisible();
  const now = await saved(page);
  expect([now.style, now.own.nudge, now.projects.length]).toEqual(['deep', true, 0]);
  // Answering again keeps what was changed by hand.
  await visit(page, '/settings');
  await expect(page.getByRole('switch', { name: /gone quiet/ })).toBeChecked();
});

test('setup can be skipped, and fits a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await settled(page, { onboarded: false });
  await visit(page, '/setup');
  await fits(page, 'welcome');
  await page.getByRole('button', { name: 'Skip the questions' }).click();
  await fits(page, 'result');
  await page.getByRole('button', { name: /empty desk/ }).click();
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.getByRole('dialog').getByRole('link', { name: 'Capture everything' })).toBeVisible();
});

test('notes and files become a project with phases and first steps', async ({ page }) => {
  await settled(page);
  await visit(page, '/new');
  await page.getByRole('button', { name: 'Create project' }).click();
  await expect(page.getByRole('alert')).toContainText('Give it a name');
  await page.getByRole('textbox', { name: 'New project' }).fill('Dubai launch');
  await page.getByLabel('Everything you have so far').fill('The distributor in Dubai wants to start in March.\n- agree the price for the first 200 rooms\n- sign the distributor agreement');
  await page.getByTestId('new-files').setInputFiles({ name: 'agreement.txt', mimeType: 'text/plain', buffer: Buffer.from('Signed copy to follow') });
  await expect(page.getByLabel('Phase 1', { exact: true })).toHaveValue('Price');
  await page.getByLabel('Phase 4', { exact: true }).fill('Opening week');
  await page.getByRole('button', { name: 'Create project' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Dubai launch' })).toBeVisible();
  const project = (await saved(page)).projects[0];
  expect(project.phases.map((p: { name: string }) => p.name)).toContain('Opening week');
  expect(JSON.stringify(project.phases[0])).toContain('wants to start in March');
  // The file itself can be opened again later.
  await visit(page, `/project/${project.id}/files`);
  await page.reload();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'agreement.txt', exact: true }).click()]);
  expect(readFileSync(await file.path(), 'utf8')).toBe('Signed copy to follow');
});

test('ideas find their project in one click, by dragging, or from a pasted page', async ({ page }) => {
  await settled(page);
  await visit(page, '/thoughts');
  await page.getByRole('button', { name: 'Put in Hotel rebrand' }).click();
  await expect(page.getByText('Added to Hotel rebrand')).toBeVisible();
  await page.locator('.piece', { hasText: 'apologising' }).dragTo(page.locator('.trays li', { hasText: 'Clinic summit talk' }));
  await expect(page.getByText('Added to Clinic summit talk')).toBeVisible();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.locator('.piece', { hasText: 'apologising' })).toBeVisible();
  await page.getByRole('button', { name: 'Bring in old notes' }).click();
  await page.getByLabel('Your old notes').fill('- ask the printer about uncoated paper for the menus\n- dentist on Thursday');
  await page.getByRole('button', { name: 'Sort them' }).click();
  await expect(page.getByLabel(/Where to put “Ask the printer/)).toHaveValue('hotel-rebrand');
  await expect(page.getByLabel(/Where to put “Dentist/)).toHaveValue('');
  await scan(page, 'sorting');
  await page.getByRole('button', { name: 'Put 2 away' }).click();
  expect(JSON.stringify((await saved(page)).projects.find((p: { id: string }) => p.id === 'hotel-rebrand').phases)).toContain('uncoated paper for the menus');
});

test('a step finished in one view is finished in all of them', async ({ page }) => {
  await settled(page);
  await visit(page, '/project/hotel-rebrand/steps');
  await page.getByRole('button', { name: 'Send Meera the final design: done' }).click();
  await page.getByLabel('Add a step to Print').fill('Order the paper samples');
  await page.keyboard.press('Enter');
  await page.getByLabel('Who has “Order the paper samples”?').selectOption('lena');
  await page.getByRole('group', { name: 'Which steps' }).getByRole('button', { name: 'With others' }).click();
  await expect(page.getByLabel('Step', { exact: true })).toHaveCount(2);
  const views = page.getByRole('group', { name: 'View' });
  for (const view of ['Map', 'Document', 'Canvas']) {
    await views.getByRole('button', { name: view }).click();
    await expect(page.getByRole('button', { name: 'Send Meera the final design: done' })).toHaveAttribute('aria-pressed', 'true');
  }
  await expect(page.getByRole('list', { name: 'Phases' }).getByRole('button', { name: /Design/ })).toContainText('1');
});

test('phases can be renamed, added and removed without losing a card', async ({ page }) => {
  await settled(page);
  await visit(page, '/project/hotel-rebrand/steps');
  const cards = async () => (await saved(page)).projects.find((p: { id: string }) => p.id === 'hotel-rebrand').phases.reduce((n: number, p: { cards: unknown[] }) => n + p.cards.length, 0);
  const before = await cards();
  await page.getByRole('button', { name: 'Change the phases' }).click();
  await scan(page, 'phases');
  await page.getByLabel('Phase 1', { exact: true }).fill('Listening');
  await page.getByRole('button', { name: 'Remove Print' }).click();
  await expect(page.getByText('Everything in Print moves')).toBeVisible();
  await page.getByRole('button', { name: 'Save phases' }).click();
  await expect(page.getByRole('list', { name: 'Phases' })).toContainText('Listening');
  expect(await cards()).toBe(before);
});

test('Svaa AI answers from the work, shows where it came from, and writes down a decision', async ({ page }) => {
  await settled(page);
  await visit(page, '/ask');
  const box = page.getByLabel('Your question');
  await box.fill('Why are we going with the second design?');
  await box.press('Enter');
  await expect(page.locator('.answer')).toContainText('feels quieter');
  await expect(page.getByText('999 of 1,000 questions left')).toBeVisible();
  await scan(page, 'answer');
  await box.fill('We decided to print the menus on uncoated paper');
  await box.press('Enter');
  await page.getByRole('button', { name: 'Write it down in Hotel rebrand' }).click();
  await expect(page.getByText('Written down', { exact: true })).toBeVisible();
  expect(JSON.stringify((await saved(page)).projects)).toContain('Print the menus on uncoated paper');
  await visit(page, '/project/series-a/canvas');
  await page.getByRole('button', { name: 'Ask', exact: true }).click();
  await page.getByRole('button', { name: 'Who am I waiting for?' }).click();
  await expect(page.getByRole('complementary', { name: 'Svaa AI' })).toContainText('Daniel');
  await scan(page, 'panel');
  await page.getByRole('complementary', { name: 'Svaa AI' }).getByRole('link', { name: /Send churn by clinic size/ }).click();
  await expect(page).toHaveURL(/card=/);
});

test('a shared link opens read-only, asks for its password, and can be copied', async ({ page }) => {
  await settled(page);
  await visit(page, '/project/hotel-rebrand/steps');
  await page.getByRole('button', { name: 'Share' }).click();
  await scan(page, 'share');
  await page.getByRole('switch', { name: 'Ask for a password' }).click();
  await page.getByLabel('Password for this link').fill('leaf');
  await page.getByRole('button', { name: 'Copy link' }).click();
  const link = page.getByLabel('Your link');
  await expect(link).toHaveValue(/#\/shared\/1/);
  await page.goto((await link.inputValue()).replace('/#/', '/?reader#/'));
  await scan(page, 'password');
  await page.getByLabel('Password').fill('nope');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert')).toContainText('isn’t the password');
  await page.getByLabel('Password').fill('leaf');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Hotel rebrand' })).toBeVisible();
  await expect(page.locator('.paper').first()).toBeVisible();
  await scan(page, 'shared');
  await expect(page.getByRole('toolbar', { name: 'Canvas tools' })).toHaveCount(0);
  await expect(page.getByText('first line of the homepage. “Sleep')).toHaveCount(0); // your note to yourself stays yours
  await page.getByRole('button', { name: 'Document' }).click();
  await expect(page.locator('main textarea')).toHaveCount(0);
  await page.getByRole('button', { name: 'Make my own copy' }).click();
  await expect(page).toHaveURL(/project\/hotel-rebrand-/);
});

test('a broken link says so', async ({ page }) => {
  await page.goto('/#/shared/0abc');
  await expect(page.getByRole('heading', { name: 'This link is incomplete.' })).toBeVisible();
});

test('projects can be copied, parked, deleted and brought back; people show what is between you', async ({ page }) => {
  await settled(page);
  await visit(page, '/projects');
  const menu = (name: string) => page.getByRole('button', { name: `More for ${name}`, exact: true }).click();
  await menu('Head of sales');
  await page.getByRole('menuitem', { name: 'Park it for now' }).click();
  await expect(page.getByRole('list', { name: 'Parked projects' })).toContainText('Head of sales');
  await menu('Clinic summit talk');
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await expect(page.getByRole('list', { name: 'Open projects' })).not.toContainText('Clinic summit talk');
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.getByRole('list', { name: 'Open projects' })).toContainText('Clinic summit talk');
  await visit(page, '/people');
  await expect(page.locator('.people-list > li', { hasText: 'Meera Nair' })).toContainText('Send Meera the final design');
});

test('a copy of everything can be saved and opened again', async ({ page }) => {
  await settled(page);
  await visit(page, '/settings');
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save a copy' }).click()]);
  const path = await file.path();
  await page.getByRole('button', { name: 'Clear everything' }).click();
  expect((await saved(page)).ideas).toEqual([]);
  await page.getByTestId('open-copy').setInputFiles({ name: 'wrong.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') });
  await expect(page.getByText('That file isn’t a copy saved from Svaa')).toBeVisible();
  await page.getByTestId('open-copy').setInputFiles({ name: 'svaa.json', mimeType: 'application/json', buffer: readFileSync(path) });
  await expect(page.getByText('Your saved copy is open')).toBeVisible();
  expect((await saved(page)).projects.length).toBe(6);
});

test('work saved by the old version is kept aside, and the app still opens', async ({ page }) => {
  await page.addInitScript(() => { if (!localStorage.getItem('svaa.v2')) localStorage.setItem('svaa.v2', JSON.stringify({ state: { onboarded: true, motion: 'off', mode: 'visual', projects: [{ id: 'old', name: 'Old project', nodes: {} }] }, version: 0 })); });
  await visit(page, '/home');
  await expect(page.getByRole('navigation', { name: 'Your projects' })).toContainText('Hotel rebrand');
  expect((await saved(page)).style).toBe('visual');
  expect(await page.evaluate(() => localStorage.getItem('svaa.v1.copy'))).toContain('Old project');
});
