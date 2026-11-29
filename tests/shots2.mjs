// Stage 2 review sheets. Start `npm run preview -- --port 4173` first.

import { chromium } from '@playwright/test';

const browser = await chromium.launch({ channel: 'msedge' });

async function shot(path, state, prepare) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 860 } });
  await page.addInitScript((s) => localStorage.setItem('svaa.v2', JSON.stringify({ state: s, version: 0 })), state);
  await page.goto('http://localhost:4173/#' + path);
  await page.locator('h1').waitFor();
  if (prepare) await prepare(page);
  await page.waitForTimeout(2800);
  const data = (await page.screenshot()).toString('base64');
  await page.close();
  return data;
}

async function sheet(file, cells) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await page.setContent(`<body style="margin:0;padding:14px;background:#777;display:grid;grid-template-columns:1fr 1fr;gap:14px;font:700 20px system-ui;align-items:start">${cells
    .map(([name, data]) => `<figure style="margin:0;background:#fff"><figcaption style="padding:6px 10px">${name}</figcaption><img style="display:block;width:100%" src="data:image/png;base64,${data}"></figure>`)
    .join('')}</body>`);
  await page.screenshot({ path: `screenshots/${file}.png`, fullPage: true });
  await page.close();
}

const dark = { theme: 'dark', motion: 'full', onboarded: true };
const answer = async (page, count) => {
  for (let q = 0; q < count; q++) {
    await page.getByText(`Question ${q + 1} of 10`).waitFor();
    await page.getByRole('radio').nth(2).click();
    if (q < count - 1 || count === 10) await page.getByRole('button', { name: /Continue →|See my result/ }).click();
  }
};

await sheet('stage2-quiz', [
  ['Question with live preview', await shot('/setup', dark, (p) => answer(p, 3))],
  ['Result', await shot('/setup', dark, (p) => answer(p, 10))],
  ['Modes', await shot('/style', { ...dark, mode: 'branching' })],
  ['Question, light', await shot('/setup', { ...dark, theme: 'light' }, (p) => answer(p, 2))],
]);

const homes = [];
for (const [mode, name] of [['lightning', 'Lightning Starter'], ['deep', 'Deep Diver'], ['branching', 'Branching Thinker'], ['visual', 'Visual Mapper'], ['organizer', 'Reluctant Organizer']]) {
  homes.push([name, await shot('/home', { ...dark, mode })]);
}
homes.push(['Visual Mapper, light', await shot('/home', { ...dark, mode: 'visual', theme: 'light' })]);
await sheet('stage2-homes', homes);

await browser.close();
