// Photographs the real app for the website: every screen the site shows, in both themes, on a
// desktop and a phone. Run with the dev server up:  npm run shots:site
// Writes screenshots/site/<name>-<theme>.webp. The clock is fixed to a weekday morning so the
// greeting and dates read the same in every picture.
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const base = process.env.SITE_URL ?? 'http://localhost:5173/#';
const out = new URL('../screenshots/site/', import.meta.url);
const only = process.argv[2];

const ask = async (page) => {
  await page.getByLabel('Your question').fill('Why are we going with the second design?');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(800);
};
const screens = [
  // name, route, work style, what to do first
  ['home', '/home'],
  ['home-deep', '/home', 'deep'],
  ['home-branching', '/home', 'branching'],
  ['home-visual', '/home', 'visual'],
  ['home-organizer', '/home', 'organizer'],
  ['notes', '/notes'],
  ['call', '/notes/call-meera'],
  ['ideas', '/thoughts'],
  ['projects', '/projects'],
  ['canvas', '/project/hotel-rebrand/canvas'],
  ['map', '/project/hotel-rebrand/map'],
  ['steps', '/project/hotel-rebrand/steps'],
  ['doc', '/project/hotel-rebrand/document'],
  ['files', '/project/hotel-rebrand/files'],
  ['ask', '/ask', undefined, ask],
  ['people', '/people'],
];
const shots = ['desktop', 'phone'].flatMap((device) => screens.map(([name, route, style, setup]) => [device === 'phone' ? `${name}-phone` : name, route, device, style, setup]));

const devices = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};

await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
for (const theme of ['light', 'dark']) {
  for (const [name, route, device, style = 'lightning', setup] of shots) {
    if (only && !name.startsWith(only)) continue;
    const context = await browser.newContext({ ...devices[device], reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date('2026-12-14T09:40:00'));
    await page.addInitScript(([theme, style]) => {
      localStorage.setItem('svaa.v2', JSON.stringify({ state: { theme, motion: 'off', onboarded: true, style }, version: 2 }));
    }, [theme, style]);
    await page.goto(base + route);
    await page.waitForTimeout(1800);
    if (setup) await setup(page);
    const png = await page.screenshot();
    const file = new URL(`${name}-${theme}.webp`, out);
    const info = await sharp(png).webp({ quality: 80, effort: 5 }).toFile(file.pathname.replace(/^\/(\w:)/, '$1'));
    console.log(`${name}-${theme}.webp`, `${Math.round(info.size / 1024)} KB`);
    await context.close();
  }
}
await browser.close();
