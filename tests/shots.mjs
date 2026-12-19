// Saves review screenshots of a running app (dev server by default).
// Usage: node tests/shots.mjs [baseUrl] name=route[@theme][@width] ...
//   node tests/shots.mjs http://localhost:5173 home=/home@light ideas=/thoughts@dark@390
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const args = process.argv.slice(2);
const base = args[0]?.startsWith('http') ? args.shift() : 'http://localhost:5173';
mkdirSync('screenshots', { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
for (const arg of args) {
  const name = arg.slice(0, arg.indexOf('='));
  const rest = arg.slice(arg.indexOf('=') + 1);
  const [route, theme = 'light', width = '1366', mode = 'lightning'] = rest.split('@');
  const page = await browser.newPage({ viewport: { width: Number(width), height: Number(width) < 600 ? 844 : 860 } });
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(`[${name}] ${m.type()}: ${m.text().slice(0, 200)}`));
  page.on('pageerror', (e) => console.log(`[${name}] pageerror: ${e.message}`));
  await page.addInitScript(([t, m]) => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('svaa.v2', JSON.stringify({ state: { theme: t, motion: 'full', onboarded: true, mode: m }, version: 0 }));
      sessionStorage.setItem('seeded', '1');
    }
  }, [theme, mode]);
  await page.goto(`${base}/#${route}`);
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `screenshots/${name}.png`, fullPage: true });
  await page.close();
}
await browser.close();
