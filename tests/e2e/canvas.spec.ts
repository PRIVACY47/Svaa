import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// The free canvas: add, type, connect and reach a menu without popup forms, and AI only when asked.
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const CANVAS = '/#/project/ledgerly/canvas';
let errors: string[];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|WebGL/.test(m.text()) && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    if (!localStorage.getItem('svaa.v2')) localStorage.setItem('svaa.v2', JSON.stringify({ state: { onboarded: true, motion: 'full' }, version: 0 }));
  });
});
test.afterEach(() => expect(errors).toEqual([]));

const ledgerly = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('svaa.v2')!).state.projects.find((p: { id: string }) => p.id === 'ledgerly'));
const titled = async (page: Page, title: string) => (await ledgerly(page)).nodes[1].find((c: { title: string }) => c.title === title);
const card = (page: Page, title: string) => page.locator('.paper', { has: page.getByRole('heading', { name: title, exact: true }) });
const rail = (page: Page, name: string) => page.getByRole('toolbar', { name: 'Canvas tools' }).getByRole('button', { name, exact: true });
const linked = async (page: Page, a: string, b: string) => (await ledgerly(page)).relationships[1].some((e: string[]) => e.includes(a) && e.includes(b));

/** A point on the canvas with no card under it. */
async function emptySpot(page: Page) {
  await expect(page.locator('.paper').first()).toBeVisible();
  await page.locator('.flow-frame').evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(300); // let the opening fit settle
  return page.evaluate(() => {
    const box = document.querySelector('.flow-frame')!.getBoundingClientRect();
    for (let y = box.bottom - 150; y > box.top + 20; y -= 40) {
      for (let x = box.right - 220; x > box.left + 20; x -= 40) {
        if (document.elementFromPoint(x, y)?.classList.contains('react-flow__pane')) return { x, y };
      }
    }
    throw new Error('no empty space');
  });
}

test('double-click adds a card to type on, and an empty one leaves nothing', async ({ page }) => {
  await page.goto(CANVAS);
  const at = await emptySpot(page);
  const cards = page.locator('.react-flow__node');
  const before = await cards.count();

  await page.mouse.dblclick(at.x, at.y);
  await expect(page.getByLabel('Card title')).toBeFocused();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(cards).toHaveCount(before);

  await page.mouse.dblclick(at.x, at.y);
  await expect(page.getByLabel('Card title')).toBeFocused();
  await page.keyboard.type('Loose thought');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Written straight onto the canvas');
  await page.keyboard.press('Escape');
  await expect(card(page, 'Loose thought')).toContainText('Written straight onto the canvas');
  expect((await titled(page, 'Loose thought')).content).toBe('Written straight onto the canvas');
  await page.reload();
  await expect(card(page, 'Loose thought')).toBeVisible();
});

test('edits text in place by clicking, and with F2 from the keyboard', async ({ page }) => {
  await page.goto(CANVAS);
  await card(page, 'Launch page').locator('h3').click();
  await page.getByLabel('Card title').fill('Story, take two');
  await emptySpot(page).then((at) => page.mouse.click(at.x, at.y)); // clicking away keeps it
  await expect(card(page, 'Story, take two')).toBeVisible();

  const node = page.locator('.react-flow__node[data-id=brief]');
  await node.focus();
  await page.keyboard.press('F2');
  await expect(page.getByLabel('Card title')).toBeFocused();
  await page.keyboard.press('Control+A');
  await page.keyboard.type('Brief, renamed');
  await page.keyboard.press('Escape');
  await expect(card(page, 'Brief, renamed')).toBeVisible();
  await expect(node).toBeFocused();
});

test('Connect stays on to chain cards, and Esc stops it', async ({ page }) => {
  await page.goto(CANVAS);
  await expect(card(page, 'Founder call, Tuesday')).toBeVisible();
  await rail(page, 'Connect').click();
  for (const title of ['Which headline leads?', 'Launch page', 'Launch page look']) await card(page, title).locator('h3').click();
  await expect.poll(() => linked(page, 'decision', 'narrative')).toBe(true);
  await expect.poll(() => linked(page, 'narrative', 'identity')).toBe(true);
  await expect(page.getByLabel('Card title')).toHaveCount(0);
  await expect(rail(page, 'Connect')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(rail(page, 'Select')).toHaveAttribute('aria-pressed', 'true');
});

test('dragging from a dot onto the body of another card connects them', async ({ page }) => {
  await page.goto(CANVAS);
  await expect(card(page, 'Which headline leads?')).toBeVisible();
  await page.locator('.flow-frame').evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(300);
  expect(await linked(page, 'decision', 'narrative').catch(() => false)).toBe(false);
  const from = (await page.locator('.react-flow__node[data-id=decision] .react-flow__handle-right').boundingBox())!;
  const to = (await card(page, 'Launch page').locator('.paper-type').boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
  await page.mouse.up();
  await expect.poll(() => linked(page, 'decision', 'narrative')).toBe(true);
});

test('right-click menu adds, changes type and deletes with undo', async ({ page }) => {
  await page.goto(CANVAS);
  const at = await emptySpot(page);
  await page.mouse.click(at.x, at.y, { button: 'right' });
  await page.getByRole('menuitem', { name: 'Add idea here' }).click();
  await expect(page.getByLabel('Card title')).toBeFocused();
  await page.keyboard.type('From the menu');
  await page.keyboard.press('Escape');
  expect((await titled(page, 'From the menu')).type).toBe('idea');

  await card(page, 'From the menu').locator('.paper-type').click({ button: 'right' });
  const result = await new AxeBuilder({ page }).withTags(tags).include('[role=menu]').analyze();
  expect(result.violations.map((v) => v.id)).toEqual([]);
  await page.getByRole('menuitemradio', { name: 'Decision' }).click();
  await expect.poll(async () => (await titled(page, 'From the menu')).type).toBe('decision');

  await card(page, 'From the menu').locator('.paper-type').click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Delete card' }).click();
  await expect(card(page, 'From the menu')).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(card(page, 'From the menu')).toBeVisible();
});

test('the menu opens from the keyboard', async ({ page }) => {
  await page.goto(CANVAS);
  await expect(card(page, 'Founder call, Tuesday')).toBeVisible();
  await page.locator('.react-flow__node[data-id=brief]').focus();
  await page.keyboard.press('Shift+F10');
  await expect(page.getByRole('menuitem', { name: 'Edit text' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.react-flow__node[data-id=brief]')).toBeFocused();
});

test('icons add cards without a popup and show their names', async ({ page }) => {
  await page.goto(CANVAS);
  await expect(card(page, 'Founder call, Tuesday')).toBeVisible();
  await rail(page, 'Pen').hover();
  await expect(page.getByRole('tooltip')).toHaveText('Pen');
  await rail(page, 'Add note').click();
  await expect(page.getByLabel('Card title')).toBeFocused();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.keyboard.type('From the rail');
  await page.keyboard.press('Escape');
  await expect(card(page, 'From the rail')).toBeVisible();
});

test('nothing moves inside the canvas, and its background is solid', async ({ page }) => {
  await page.goto(CANVAS);
  await expect(card(page, 'Founder call, Tuesday')).toBeVisible();
  await page.waitForTimeout(1200); // entrance transitions finish
  const state = await page.evaluate(() => {
    const board = document.querySelector('.board')!;
    return {
      moving: board.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming().iterations === Infinity).length,
      background: getComputedStyle(board).backgroundColor,
    };
  });
  expect(state.moving).toBe(0);
  expect(state.background).not.toMatch(/\/|rgba/); // no transparency
});

test('a project can start blank, with no AI', async ({ page }) => {
  await page.goto('/#/new');
  await page.getByLabel('Project name').fill('By hand');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('radio', { name: /A blank canvas/ })).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('button', { name: 'Open blank canvas' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'By hand' })).toBeVisible();
  await expect(page.getByText('Double-click anywhere to write')).toBeVisible();
  await expect(page.locator('.react-flow__node')).toHaveCount(0);

  await page.getByRole('toolbar', { name: 'Canvas tools' }).getByRole('button', { name: 'Add note' }).click();
  await expect(page.getByLabel('Card title')).toBeFocused();
  await page.keyboard.type('First thought');
  await page.keyboard.press('Escape');
  await expect(card(page, 'First thought')).toBeVisible();

  // Every screen copes with a project that has no steps.
  for (const mode of ['lightning', 'deep', 'branching', 'visual', 'organizer']) {
    await page.evaluate((m) => {
      const saved = JSON.parse(localStorage.getItem('svaa.v2')!);
      saved.state.mode = m;
      localStorage.setItem('svaa.v2', JSON.stringify(saved));
    }, mode);
    await page.goto('/#/home');
    await page.reload();
    await expect(page.locator('h1')).toBeVisible();
  }
});

test('free canvas fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto(CANVAS);
  await expect(page.locator('.paper').first()).toBeVisible();
  await rail(page, 'Add note').click();
  await expect(page.getByLabel('Card title')).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
