// Stage 3 review sheet. Start `npm run preview -- --port 4173` first.
import { chromium } from '@playwright/test';

const browser = await chromium.launch({ channel: 'msedge' });

async function shot(path, theme, prepare) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  await page.addInitScript((t) => localStorage.setItem('svaa.v2', JSON.stringify({ state: { theme: t, motion: 'full', onboarded: true }, version: 0 })), theme);
  await page.goto('http://localhost:4173/#' + path);
  await page.locator('h1').waitFor();
  if (prepare) await prepare(page);
  await page.waitForTimeout(2200);
  const data = (await page.screenshot()).toString('base64');
  await page.close();
  return data;
}

const fill = async (page) => {
  await page.getByLabel('Project name').fill('Founders newsletter');
  await page.getByLabel(/Notes and links/).fill('Three interview recordings, a pile of quotes. https://example.com/notes');
  await page.locator('input[type=file]').setInputFiles('public/svaa.png');
  await page.getByRole('checkbox').first().check();
  await page.getByRole('button', { name: 'Generate with AI' }).click();
};

const cells = [
  ['New project with a generated plan', await shot('/new', 'dark', fill)],
  ['Ideas', await shot('/thoughts', 'dark')],
  ['Preview of the created project', await shot('/new', 'dark', async (p) => {
    await fill(p);
    await p.getByRole('button', { name: 'Open project canvas →' }).click();
  })],
  ['New project, light', await shot('/new', 'light', fill)],
];

const sheet = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await sheet.setContent(`<body style="margin:0;padding:14px;background:#777;display:grid;grid-template-columns:1fr 1fr;gap:14px;font:700 20px system-ui;align-items:start">${cells
  .map(([name, data]) => `<figure style="margin:0;background:#fff"><figcaption style="padding:6px 10px">${name}</figcaption><img style="display:block;width:100%" src="data:image/png;base64,${data}"></figure>`)
  .join('')}</body>`);
await sheet.screenshot({ path: 'screenshots/stage3.png', fullPage: true });
await browser.close();
