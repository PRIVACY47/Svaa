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

// A call recorded with the Notetaker, so its screen shows real use.
const meeting = {
  id: 'm-ledgerly', title: 'Ledgerly launch call', date: '2026-12-14', language: 'en', notes: 'Lead with reminders, not the whole product. Rohan to send two more customer quotes by Thursday.',
  lines: [
    ['others', 0, 'Most of our customers don’t hate invoicing. They hate chasing people to get paid.'],
    ['me', 9, 'That’s the line. What if the launch video opens with exactly that?'],
    ['others', 17, 'I like it. It feels calm, not salesy.'],
    ['me', 24, 'Then the page leads with reminders, and the rest of the product can wait below.'],
    ['others', 33, 'Agreed. I can send two more customer quotes by Thursday.'],
    ['me', 40, 'Perfect. I’ll pick the headline after I see them.'],
  ].map(([speaker, at, text], i) => ({ id: `l${i}`, speaker, at, text })),
};

const shots = [
  // name, route, device, mode, setup
  ['home', '/home', 'desktop'],
  ['home-deep', '/home', 'desktop', 'deep'],
  ['home-branching', '/home', 'desktop', 'branching'],
  ['home-visual', '/home', 'desktop', 'visual'],
  ['home-organizer', '/home', 'desktop', 'organizer'],
  ['ideas', '/thoughts', 'desktop'],
  ['canvas', '/project/ledgerly/canvas', 'desktop'],
  ['map', '/project/ledgerly/canvas?view=map', 'desktop'],
  ['steps', '/project/ledgerly/canvas?view=checklist', 'desktop'],
  ['doc', '/project/ledgerly/canvas?view=document', 'desktop'],
  ['ask', '/project/ledgerly/canvas', 'desktop', undefined, async (page) => {
    await page.locator('#ai-dock-input').fill('What should I do next?');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(4500);
  }],
  ['notes', '/notes', 'desktop'],
  ['home-phone', '/home', 'phone'],
  ['ideas-phone', '/thoughts', 'phone'],
  ['canvas-phone', '/project/ledgerly/canvas', 'phone'],
  ['map-phone', '/project/ledgerly/canvas?view=map', 'phone'],
  ['steps-phone', '/project/ledgerly/canvas?view=checklist', 'phone'],
  ['doc-phone', '/project/ledgerly/canvas?view=document', 'phone'],
  ['deep-phone', '/home', 'phone', 'deep'],
  ['branching-phone', '/home', 'phone', 'branching'],
  ['visual-phone', '/home', 'phone', 'visual'],
  ['organizer-phone', '/home', 'phone', 'organizer'],
  ['notes-phone', '/notes', 'phone'],
  ['ask-phone', '/project/ledgerly/canvas', 'phone', undefined, async (page) => {
    await page.locator('#ai-dock-input').fill('What should I do next?');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(4500);
  }],
];

const devices = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};

await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
for (const theme of ['light', 'dark']) {
  for (const [name, route, device, mode = 'lightning', setup] of shots) {
    if (only && !name.startsWith(only)) continue;
    const context = await browser.newContext({ ...devices[device], reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date('2026-12-14T09:40:00'));
    await page.addInitScript(([theme, mode, meeting]) => {
      localStorage.setItem('svaa.v2', JSON.stringify({ state: { theme, motion: 'off', onboarded: true, mode, meetings: [meeting] }, version: 1 }));
    }, [theme, mode, meeting]);
    await page.goto(base + route);
    await page.waitForTimeout(1800);
    if (setup) await setup(page);
    // The app's preview footnote is for people using this build, not for the site's pictures.
    await page.addStyleTag({ content: '.ai-note { display: none !important; }' });
    const png = await page.screenshot();
    const file = new URL(`${name}-${theme}.webp`, out);
    const info = await sharp(png).webp({ quality: 80, effort: 5 }).toFile(file.pathname.replace(/^\/(\w:)/, '$1'));
    console.log(`${name}-${theme}.webp`, `${Math.round(info.size / 1024)} KB`);
    await context.close();
  }
}
await browser.close();
