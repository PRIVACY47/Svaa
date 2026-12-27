import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { fits, saved, settled } from './help';

// The canvas: add, write, join and rearrange without a single pop-up form.
const CANVAS = '/#/project/hotel-rebrand/canvas';
let errors: string[];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|WebGL/.test(m.text()) && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await settled(page, { motion: 'full' });
});
test.afterEach(() => expect(errors).toEqual([]));

interface Saved { cards: { id: string; title: string; text: string; type: string; x: number; y: number; who?: string }[]; lines: string[][]; ink: unknown[] }
const design = async (page: Page): Promise<Saved> => (await saved(page)).projects.find((p: { id: string }) => p.id === 'hotel-rebrand').phases.find((p: { id: string }) => p.id === 'design');
const titled = async (page: Page, title: string) => (await design(page)).cards.find((c) => c.title === title)!;
const joined = async (page: Page, a: string, b: string) => (await design(page)).lines.some((l) => l.includes(a) && l.includes(b));
const card = (page: Page, title: string) => page.locator('.paper', { has: page.getByRole('heading', { name: title, exact: true }) });
const node = (page: Page, id: string) => page.locator(`.react-flow__node[data-id="${id}"]`);
const rail = (page: Page, name: string | RegExp) => page.getByRole('toolbar', { name: 'Canvas tools' }).getByRole('button', { name, exact: typeof name === 'string' });
async function open(page: Page) {
  await page.goto(CANVAS);
  await expect(card(page, 'Going with the second design')).toBeVisible();
  await page.waitForTimeout(700); // the opening view settles
}
/** A point on the canvas with nothing under it, and room for a new card. */
const emptySpot = (page: Page) => page.evaluate(() => {
  const box = document.querySelector('.react-flow')!.getBoundingClientRect();
  const free = (x: number, y: number) => document.elementFromPoint(x, y)?.classList.contains('react-flow__pane');
  for (let y = box.bottom - 130; y > box.top + 20; y -= 30) for (let x = box.left + 120; x < box.right - 260; x += 40) if (free(x, y) && free(x + 200, y) && free(x + 100, y + 40)) return { x, y };
  throw new Error('no empty space');
});

test('double-click adds a card to write on, and an empty one leaves nothing', async ({ page }) => {
  await open(page);
  const at = await emptySpot(page), cards = page.locator('.react-flow__node'), before = await cards.count();
  await page.mouse.dblclick(at.x, at.y);
  await expect(page.getByLabel('Card title')).toBeFocused();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(cards).toHaveCount(before);
  await page.mouse.dblclick(at.x, at.y);
  await page.getByLabel('Card title').fill('Ask about the garden path');
  await page.keyboard.press('Enter');
  await page.keyboard.type('It floods in spring');
  await page.keyboard.press('Escape');
  await expect(card(page, 'Ask about the garden path')).toContainText('It floods in spring');
  await page.reload();
  await expect(card(page, 'Ask about the garden path')).toBeVisible();
});

test('words are edited in place by clicking, and with F2 from the keyboard', async ({ page }) => {
  await open(page);
  await card(page, 'Launch dates').getByRole('heading').dblclick();
  await page.getByLabel('Card title').fill('Dates to hold');
  const at = await emptySpot(page);
  await page.mouse.click(at.x, at.y);
  await expect(card(page, 'Dates to hold')).toBeVisible();
  await node(page, 'h-second').focus();
  await page.keyboard.press('F2');
  await expect(page.getByLabel('Card title')).toBeFocused();
  await page.keyboard.press('Control+A');
  await page.keyboard.type('The second design it is');
  await page.keyboard.press('Escape');
  await expect(card(page, 'The second design it is')).toBeVisible();
  await expect(node(page, 'h-second')).toBeFocused();
});

test('Connect joins card after card until Esc, and a line can be cut', async ({ page }) => {
  await open(page);
  await rail(page, 'Connect').click();
  for (const title of ['guest-survey.pdf', 'Launch dates']) await card(page, title).getByRole('heading').click();
  await expect.poll(() => joined(page, 'h-survey', 'h-dates')).toBe(true);
  await expect(rail(page, 'Connect')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(rail(page, 'Select')).toHaveAttribute('aria-pressed', 'true');
  await node(page, 'h-dates').focus();
  await page.keyboard.press('Shift+F10');
  await page.getByRole('menuitem', { name: 'Remove a line' }).press('ArrowRight');
  await page.getByRole('menuitem', { name: 'To guest-survey.pdf' }).click();
  await expect.poll(() => joined(page, 'h-survey', 'h-dates')).toBe(false);
});

test('dragging from the dot of a picked card onto another joins them', async ({ page }) => {
  await open(page);
  await card(page, 'Launch dates').locator('.paper-type').click();
  const from = (await node(page, 'h-dates').locator('.react-flow__handle-right').boundingBox())!, to = (await card(page, 'The second design').getByRole('heading').boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
  await page.mouse.up();
  await expect.poll(() => joined(page, 'h-dates', 'h-look')).toBe(true);
});

test('the right-click menu adds, changes and deletes, and undo brings it back', async ({ page }) => {
  await open(page);
  const at = await emptySpot(page);
  await page.mouse.click(at.x, at.y, { button: 'right' });
  await page.getByRole('menuitem', { name: 'Add an idea' }).click();
  await page.getByLabel('Card title').fill('A quiet hour at breakfast');
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await titled(page, 'A quiet hour at breakfast'))?.type).toBe('idea');
  const menu = () => card(page, 'A quiet hour at breakfast').locator('.paper-type').click({ button: 'right' });
  await menu();
  expect((await new AxeBuilder({ page }).include('[role=menu]').analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.getByRole('menuitem', { name: 'Turn it into' }).press('ArrowRight');
  await page.getByRole('menuitemcheckbox', { name: 'Decision' }).click();
  await expect.poll(async () => (await titled(page, 'A quiet hour at breakfast')).type).toBe('decision');
  await menu();
  await page.getByRole('menuitem', { name: 'Delete card' }).click();
  await expect(card(page, 'A quiet hour at breakfast')).toHaveCount(0);
  await page.keyboard.press('Control+z');
  await expect(card(page, 'A quiet hour at breakfast')).toBeVisible();
});

test('a card from the tools never covers another, and moves by keyboard and by dragging', async ({ page }) => {
  await open(page);
  await rail(page, 'Pen').hover();
  await expect(page.getByRole('tooltip')).toHaveText(/Pen/);
  await rail(page, /note/i).click();
  await page.getByLabel('Card title').fill('Call the sign maker');
  await page.keyboard.press('Escape');
  const over = await page.evaluate(() => {
    const boxes = [...document.querySelectorAll('.react-flow__node')].map((n) => n.getBoundingClientRect());
    return boxes.flatMap((a, i) => boxes.slice(i + 1).filter((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)).length;
  });
  expect(over).toBe(0);
  const id = (await titled(page, 'Call the sign maker')).id, start = await titled(page, 'Call the sign maker');
  await node(page, id).focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await titled(page, 'Call the sign maker')).x).toBeGreaterThan(start.x);
  const box = (await node(page, id).locator('.paper-type').boundingBox())!, was = await titled(page, 'Call the sign maker');
  await page.mouse.move(box.x + 20, box.y + 5);
  await page.mouse.down();
  await page.mouse.move(box.x + 60, box.y + 45, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => (await titled(page, 'Call the sign maker')).y).toBeGreaterThan(was.y);
});

test('the pen draws and undo takes it back; a file can be attached', async ({ page }) => {
  await open(page);
  await rail(page, 'Pen').click();
  const area = (await page.getByLabel('Drawing area').boundingBox())!;
  await page.mouse.move(area.x + 300, area.y + 300);
  await page.mouse.down();
  await page.mouse.move(area.x + 380, area.y + 340, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => (await design(page)).ink.length).toBe(1);
  await page.getByRole('toolbar', { name: 'Undo and zoom' }).getByRole('button', { name: /Undo/ }).click();
  await expect.poll(async () => (await design(page)).ink.length).toBe(0);
  await page.keyboard.press('Escape');
  await page.locator('input[type=file]').first().setInputFiles({ name: 'sign-quote.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') });
  await expect(card(page, 'sign-quote.pdf')).toBeVisible();
});

test('nothing moves by itself on the canvas, and its background is solid', async ({ page }) => {
  await open(page);
  await page.waitForTimeout(600);
  const state = await page.evaluate(() => {
    const board = document.querySelector('.react-flow')!.parentElement!;
    let at: Element | null = board, background = 'rgba(0, 0, 0, 0)';
    while (at && background === 'rgba(0, 0, 0, 0)') { background = getComputedStyle(at).backgroundColor; at = at.parentElement; }
    return { moving: board.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming().iterations === Infinity).length, background };
  });
  expect(state.moving).toBe(0);
  expect(state.background).not.toMatch(/\/|rgba/);
});

test('the canvas works on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto(CANVAS);
  await expect(page.locator('.paper').first()).toBeVisible();
  await rail(page, /note/i).click();
  await expect(page.getByLabel('Card title')).toBeFocused();
  await fits(page, 'canvas');
});
