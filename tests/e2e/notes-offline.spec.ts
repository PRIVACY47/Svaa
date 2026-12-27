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
  test.setTimeout(60_000);
  await page.addInitScript(() => localStorage.setItem('svaa.v2', JSON.stringify({ state: { onboarded: true, motion: 'off' }, version: 2 })));
  await page.goto('/#/notes');
  await expect(page.locator('h1')).toBeVisible();
  const before = await page.locator('.n-library li').count();
  await page.getByRole('button', { name: /A room, or just me/ }).click();
  await page.getByRole('button', { name: 'Record now' }).click();
  await expect(page.getByRole('alert')).toContainText('The speech model could not be loaded', { timeout: 45_000 });
  await expect(page.getByRole('button', { name: 'Record now' })).toBeEnabled();
  await expect(page.locator('.n-library li')).toHaveCount(before);
});
