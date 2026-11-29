// Stage 4 review sheet. Start `npm run preview -- --port 4173` first.
import { chromium } from '@playwright/test';

const browser = await chromium.launch({ channel: 'msedge' });
async function shot(path, theme, prepare) {
  const page = await browser.newPage({ viewport: { width: 1360, height: 960 } });
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 160)));
  await page.addInitScript((t) => localStorage.setItem('svaa.v2', JSON.stringify({ state: { theme: t, motion: 'full', onboarded: true }, version: 0 })), theme);
  await page.goto('http://localhost:4173/#' + path);
  await page.locator('h1').waitFor();
  await page.waitForTimeout(1500);
  if (prepare) await prepare(page);
  await page.waitForTimeout(1800);
  const data = (await page.screenshot()).toString('base64');
  await page.close();
  return data;
}
const canvas = '/project/aster/canvas';
const cells = [
  ['Canvas', await shot(canvas, 'dark')],
  ['Ask AI', await shot(canvas, 'dark', async (p) => {
    await p.getByRole('button', { name: 'Ask AI' }).click();
    await p.getByRole('button', { name: 'What should I do next?' }).click();
  })],
  ['Mind map', await shot(`${canvas}?view=map`, 'dark')],
  ['Checklist', await shot(`${canvas}?view=checklist`, 'dark')],
  ['Canvas, light', await shot(canvas, 'light')],
  ['Projects', await shot('/projects', 'dark')],
];
const sheet = await browser.newPage({ viewport: { width: 1700, height: 900 } });
await sheet.setContent(`<body style="margin:0;padding:14px;background:#777;display:grid;grid-template-columns:1fr 1fr;gap:14px;font:700 20px system-ui;align-items:start">${cells
  .map(([name, data]) => `<figure style="margin:0;background:#fff"><figcaption style="padding:6px 10px">${name}</figcaption><img style="display:block;width:100%" src="data:image/png;base64,${data}"></figure>`)
  .join('')}</body>`);
await sheet.screenshot({ path: 'screenshots/stage4.png', fullPage: true });
await browser.close();
