import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { fits, saved, scan } from './help';

// The real capture and cutting run here. Only the speech model is replaced, so nothing large is downloaded.
const standIn = `
  let n = 0;
  addEventListener('message', ({ data }) => {
    if (data.type === 'load') setTimeout(() => postMessage({ type: 'ready' }), 50);
    else postMessage({ type: 'result', id: data.id, text: ++n === 1 ? 'I will send the new prices to Arjun on Friday.' : 'line ' + n + ' in ' + data.language });
  });`;

test.use({ launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] }, permissions: ['microphone'] });

let errors: string[];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/whisper\.worker-.*\.js$/, (route) => route.fulfill({ contentType: 'text/javascript', body: standIn }));
  await page.addInitScript(() => {
    if (!localStorage.getItem('svaa.v2')) localStorage.setItem('svaa.v2', JSON.stringify({ state: { onboarded: true, motion: 'off' }, version: 2 }));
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

test('records a call, picks out what matters, and files it in a project', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/#/home');
  await page.getByRole('navigation', { name: 'Workspace' }).getByRole('link', { name: /Notetaker/ }).click();
  await page.getByLabel('Who is it with?').fill('Arjun');
  await page.getByLabel('Language being spoken').selectOption('te');
  await page.getByRole('button', { name: 'Record a call' }).click();
  await expect(page.getByRole('heading', { name: 'Listening' })).toBeVisible();
  await expect(page.getByText('Hearing the call and your microphone.')).toBeVisible();
  await scan(page, 'listening');
  await page.getByLabel('Your own notes').fill('Follow up on Friday');

  // It carries on while you work somewhere else.
  await page.getByRole('navigation', { name: 'Workspace' }).getByRole('link', { name: /Ideas/ }).click();
  await expect(page.getByRole('link', { name: /Recording/ })).toBeVisible();
  await page.waitForTimeout(2500);
  await page.getByRole('link', { name: /Recording/ }).click();
  await page.getByRole('button', { name: 'Stop and save' }).click();
  await expect(page.getByRole('button', { name: 'Record a call' })).toBeVisible();
  await page.getByRole('status').filter({ hasText: 'is saved' }).getByRole('link').click();

  const words = page.getByRole('list', { name: 'Transcript' });
  await expect(words).toContainText('Arjun');
  await expect(words).toContainText('in te');
  await expect(page.getByLabel('My notes')).toHaveValue('Follow up on Friday');
  await page.getByLabel('Title').fill('Prices with Arjun');
  await scan(page, 'call');
  await page.getByLabel('Which project is this about?').selectOption('singapore-launch');
  await page.getByRole('button', { name: /^Put (it|all of them) in Singapore launch/ }).click();
  expect(JSON.stringify((await saved(page)).projects.find((p: { id: string }) => p.id === 'singapore-launch').phases)).toMatch(/send the new prices/i);

  await page.getByRole('button', { name: 'More for this recording' }).click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', { name: 'Download as text' }).click()]);
  expect(file.suggestedFilename()).toBe('Prices-with-Arjun.txt');
  expect(readFileSync(await file.path(), 'utf8')).toContain('Follow up on Friday');
  await page.reload();
  await expect(page.getByLabel('Title')).toHaveValue('Prices with Arjun');

  await page.goto('/#/notes');
  await page.getByRole('button', { name: 'More for Prices with Arjun' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await expect(page.getByRole('link', { name: /Prices with Arjun/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.getByRole('link', { name: /Prices with Arjun/ })).toBeVisible();
});

test('a line on a call becomes a step beside the words, and leads to its card', async ({ page }) => {
  await page.goto('/#/notes/call-taxi');
  await expect(page.locator('h1')).toBeVisible();
  const add = page.getByRole('button', { name: /^Keep this: “/ }).first();
  const words = /“(.*)”/.exec((await add.getAttribute('aria-label'))!)![1];
  await add.click();
  await page.getByRole('menuitem', { name: 'Next step' }).click();
  const call = (await saved(page)).calls.find((c: { id: string }) => c.id === 'call-taxi');
  const line = call.lines.find((l: { text: string }) => l.text === words);
  expect(call.kept.find((k: { line: string }) => k.line === line.id).kind).toBe('step');
  await page.getByRole('button', { name: 'Put it there' }).first().click();
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeVisible();
});

test('explains when the shared screen has no sound', async ({ page }) => {
  await page.addInitScript(() => { (window as unknown as { shareSilent: boolean }).shareSilent = true; });
  await page.goto('/#/notes');
  await expect(page.locator('h1')).toBeVisible();
  const before = await page.locator('.n-library li').count();
  await page.getByRole('button', { name: 'Record a call' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('alert')).toContainText(/sound|audio/i);
  await expect(page.locator('.n-library li')).toHaveCount(before);
});

test('needs something to listen to, and fits a phone in dark', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/#/notes');
  await page.getByRole('button', { name: /A room, or just me/ }).click();
  await page.getByText('Sound and accuracy').click();
  await page.getByRole('switch', { name: 'My microphone' }).click();
  await expect(page.getByRole('button', { name: 'Record now' })).toBeDisabled();
  await fits(page, 'notetaker');
  await scan(page, 'notetaker on a phone');
});
