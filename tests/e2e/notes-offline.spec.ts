import { expect, test } from '@playwright/test';

// Runs the real transcriber with the model hosts unreachable, so nothing is downloaded.
test.use({
  launchOptions: { args: [
    '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
    '--host-resolver-rules=MAP huggingface.co ~NOTFOUND, MAP *.huggingface.co ~NOTFOUND, MAP *.hf.co ~NOTFOUND, MAP cdn.jsdelivr.net ~NOTFOUND',
  ] },
  permissions: ['microphone'],
});

test('says so plainly when the speech model cannot be fetched, and keeps no empty notes', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('svaa.v2', JSON.stringify({ state: { onboarded: true, motion: 'off' }, version: 0 })));
  await page.goto('/#/notes');
  await page.getByRole('button', { name: 'Start notes' }).click();
  await expect(page.getByRole('alert')).toContainText('The speech model could not be loaded', { timeout: 45_000 });
  await expect(page.getByRole('button', { name: 'Start notes' })).toBeEnabled();
  await expect(page.getByText('Your notes will appear here.')).toBeVisible();
});
