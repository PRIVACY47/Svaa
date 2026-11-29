// Review sheet for the landing page and living background. Start `npm run preview -- --port 4173` first.
import { chromium } from '@playwright/test';

const browser = await chromium.launch({ channel: 'msedge' });
const open = async (path, theme, width = 1280, height = 800) => {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('console', (m) => m.type() === 'error' && console.log('console error:', m.text().slice(0, 200)));
  await page.addInitScript((t) => localStorage.setItem('svaa.v2', JSON.stringify({ state: { theme: t, motion: 'full', onboarded: false }, version: 0 })), theme);
  await page.goto('http://localhost:4173' + path);
  await page.locator('h1').waitFor();
  await page.waitForTimeout(2600);
  return page;
};
const grab = async (page) => (await page.screenshot()).toString('base64');

const cells = [];
for (const theme of ['dark', 'light']) {
  const page = await open('/', theme);
  await page.mouse.move(900, 260);
  await page.waitForTimeout(600);
  cells.push([`Hero, ${theme}`, await grab(page)]);
  if (theme === 'dark') {
    for (const [index, name] of [[1, 'Scroll: connect'], [2, 'Scroll: shape'], [3, 'Scroll: notice'], [4, 'Scroll: return']]) {
      await page.evaluate((i) => document.querySelectorAll('.chapter')[i].scrollIntoView({ block: i === 4 ? 'end' : 'start' }), index);
      await page.waitForTimeout(2800);
      cells.push([name, await grab(page)]);
    }
  }
  await page.close();
}
const home = await open('/#/home', 'dark');
await home.mouse.move(520, 380);
await home.waitForTimeout(500);
cells.push(['Home with living background', await grab(home)]);

const sheet = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await sheet.setContent(`<body style="margin:0;padding:14px;background:#777;display:grid;grid-template-columns:1fr 1fr;gap:14px;font:700 20px system-ui;align-items:start">${cells
  .map(([name, data]) => `<figure style="margin:0;background:#fff"><figcaption style="padding:6px 10px">${name}</figcaption><img style="display:block;width:100%" src="data:image/png;base64,${data}"></figure>`)
  .join('')}</body>`);
await sheet.screenshot({ path: 'screenshots/future.png', fullPage: true });
await browser.close();
