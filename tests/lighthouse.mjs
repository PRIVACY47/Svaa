// Lighthouse on the production build. Start `npm run preview -- --port 4173` first.
// Usage: node tests/lighthouse.mjs [runs]   (reports the median performance run)
import * as chromeLauncher from 'chrome-launcher';
import lighthouse, { desktopConfig } from 'lighthouse';

const runs = Number(process.argv[2] ?? 1);
const pages = [['landing', '/'], ['home', '/#/home'], ['canvas', '/#/project/hotel-rebrand/canvas']];
const chrome = await chromeLauncher.launch({ chromeFlags: ['--headless=new'] });
const score = (c) => Math.round(c.score * 100);

try {
  for (const [form, config] of [['mobile', undefined], ['desktop', desktopConfig]]) {
    for (const [name, path] of pages) {
      const results = [];
      for (let i = 0; i < runs; i++) {
        const { lhr } = await lighthouse('http://localhost:4173' + path,
          { port: chrome.port, onlyCategories: ['performance', 'accessibility', 'best-practices'], logLevel: 'error' }, config);
        results.push(lhr);
      }
      results.sort((a, b) => a.categories.performance.score - b.categories.performance.score);
      const lhr = results[Math.floor(results.length / 2)];
      const m = (id) => lhr.audits[id].displayValue;
      console.log(`${form.padEnd(7)} ${name.padEnd(8)} perf ${score(lhr.categories.performance)} a11y ${score(lhr.categories.accessibility)} bp ${score(lhr.categories['best-practices'])} | FCP ${m('first-contentful-paint')} LCP ${m('largest-contentful-paint')} TBT ${m('total-blocking-time')} CLS ${m('cumulative-layout-shift')}`);
      for (const category of ['accessibility', 'best-practices']) {
        for (const ref of lhr.categories[category].auditRefs) {
          const audit = lhr.audits[ref.id];
          if (ref.weight && audit.score !== null && audit.score < 1) console.log(`          ${category}: ${ref.id}`);
        }
      }
    }
  }
} finally {
  try { await chrome.kill(); } catch { /* Windows can hold the temporary profile briefly. */ }
}
