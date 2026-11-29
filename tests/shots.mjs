// Saves review screenshots. Start `npm run preview -- --port 4173` first.
import { chromium } from '@playwright/test';

const browser = await chromium.launch({ channel: 'msedge' });
const shots = [
  ['home-dark', 'dark', '/#/home', 1280, 900],
  ['home-light', 'light', '/#/home', 1280, 900],
  ['preferences-dark', 'dark', '/#/settings', 1280, 760],
  ['home-mobile', 'dark', '/#/home', 360, 780],
];
for (const [name, theme, path, width, height] of shots) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.addInitScript((t) => localStorage.setItem('svaa.v2', JSON.stringify({ state: { theme: t, motion: 'full' }, version: 0 })), theme);
  await page.goto('http://localhost:4173' + path);
  await page.waitForTimeout(2600); // let entrance animations finish
  await page.screenshot({ path: `screenshots/${name}.png` });
  await page.close();
}
await browser.close();
