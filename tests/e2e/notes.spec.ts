import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// The real capture and cutting run here. Only the speech model is replaced, so nothing large is downloaded.
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const standIn = `
  let n = 0;
  addEventListener('message', ({ data }) => {
    if (data.type === 'load') setTimeout(() => postMessage({ type: 'ready' }), 50);
    else postMessage({ type: 'result', id: data.id, text: 'line ' + (++n) + ' in ' + data.language });
  });`;

test.use({ launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] }, permissions: ['microphone'] });

let errors: string[];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/whisper\.worker-.*\.js$/, (route) => route.fulfill({ contentType: 'text/javascript', body: standIn }));
  await page.addInitScript(() => {
    if (!localStorage.getItem('svaa.v2')) localStorage.setItem('svaa.v2', JSON.stringify({ state: { onboarded: true, motion: 'off' }, version: 0 }));
    // Stands in for the screen picker: a steady tone as the "computer audio".
    navigator.mediaDevices.getDisplayMedia = async () => {
      const audio = new AudioContext();
      const tone = audio.createOscillator();
      const out = audio.createMediaStreamDestination();
      tone.connect(out);
      tone.start();
      await audio.resume();
      return (window as unknown as { shareSilent?: boolean }).shareSilent ? new MediaStream() : out.stream;
    };
  });
});
test.afterEach(() => expect(errors).toEqual([]));

const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('svaa.v2')!).state);
const scan = async (page: Page) => (await new AxeBuilder({ page }).withTags(tags).analyze()).violations.map((v) => v.id);

test('records you and the computer, saves the notes and reuses them', async ({ page }) => {
  await page.goto('/#/home');
  await page.getByRole('navigation', { name: 'Workspace' }).getByRole('link', { name: 'Notetaker' }).click();
  await page.getByRole('checkbox', { name: /Computer audio/ }).check();
  await page.getByLabel('Language being spoken').selectOption('te');
  await page.getByRole('button', { name: 'Start notes' }).click();
  await expect(page.getByRole('heading', { name: 'Listening' })).toBeVisible();
  await expect(page.getByText('Hearing: computer audio and your microphone.')).toBeVisible();
  expect(await scan(page)).toEqual([]);

  // Recording carries on while working elsewhere.
  await page.getByRole('navigation', { name: 'Workspace' }).getByRole('link', { name: 'Ideas' }).click();
  await expect(page.getByRole('link', { name: 'Recording. Open the Notetaker' })).toBeVisible();
  await page.waitForTimeout(2500);
  await page.getByRole('link', { name: 'Recording. Open the Notetaker' }).click();

  await page.getByRole('button', { name: 'Stop and save' }).click();
  await expect(page.getByRole('button', { name: 'Start notes' })).toBeVisible();
  const transcript = page.getByRole('list', { name: 'Transcript' });
  await expect(transcript).toContainText('Others:');
  await expect(transcript).toContainText('in te');
  await expect(page.getByRole('link', { name: 'Recording. Open the Notetaker' })).toHaveCount(0);

  await page.getByLabel('Title').fill('Planning call');
  await page.getByLabel('My notes').fill('Follow up on Friday');
  await page.reload();
  await expect(page.getByLabel('Title')).toHaveValue('Planning call');
  await expect(transcript).toContainText('Others:');
  expect(await scan(page)).toEqual([]);

  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download text' }).click()]);
  expect(file.suggestedFilename()).toBe('Planning-call.txt');
  expect(readFileSync(await file.path(), 'utf8')).toContain('Follow up on Friday');

  await page.getByRole('button', { name: 'Save to Ideas' }).click();
  expect((await saved(page)).thoughts[0].text).toContain('Planning call');
  await page.getByRole('button', { name: 'Add to canvas' }).click();
  expect(JSON.stringify((await saved(page)).projects[0].nodes)).toContain('Planning call');

  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('Your notes will appear here.')).toBeVisible();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.getByLabel('Title')).toHaveValue('Planning call');
});

test('explains when the shared screen has no sound', async ({ page }) => {
  await page.addInitScript(() => { (window as unknown as { shareSilent: boolean }).shareSilent = true; });
  await page.goto('/#/notes');
  await page.getByRole('checkbox', { name: /Computer audio/ }).check();
  await page.getByRole('button', { name: 'Start notes' }).click();
  await expect(page.getByRole('alert')).toContainText('No computer audio was shared');
  expect((await saved(page)).meetings ?? []).toEqual([]);
});

test('needs at least one source, and fits a phone in dark', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/#/notes');
  await page.getByRole('checkbox', { name: /My microphone/ }).uncheck();
  await expect(page.getByRole('button', { name: 'Start notes' })).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(await scan(page)).toEqual([]);
});
