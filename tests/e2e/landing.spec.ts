import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// The public site: Home, Features, Pricing, About and the Blog, and the ways into the app.
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const pages = ['/', '/#/v2', '/#/features', '/#/pricing', '/#/about', '/#/coming-soon', '/#/blog', '/#/blog/we-forgot-to-cap-ai-credits'];
let errors: string[];

test.beforeEach(({ page }) => {
  errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
});
test.afterEach(() => expect(errors).toEqual([]));

const seed = (page: Page, state: Record<string, unknown>) =>
  page.addInitScript((s) => {
    if (!localStorage.getItem('svaa.v2')) localStorage.setItem('svaa.v2', JSON.stringify({ state: s, version: 1 }));
  }, state);

test('every way in opens setup for someone new', async ({ page }) => {
  for (const open of [
    () => page.getByRole('banner').getByRole('link', { name: 'Get started' }),
    () => page.getByRole('main').getByRole('link', { name: 'Get started free' }).first(),
    () => page.getByRole('contentinfo').getByRole('link', { name: 'Get started free' }),
  ]) {
    await page.goto('/');
    await open().click();
    await expect(page).toHaveURL(/#\/setup$/);
    await expect(page.getByRole('heading', { level: 1, name: 'What should Svaa call you?' })).toBeVisible();
  }
});

test('Log in says accounts are coming soon, and still lets someone start', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('banner').getByRole('link', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Coming soon.' })).toBeVisible();
  await page.getByRole('main').getByRole('link', { name: 'Get started free' }).click();
  await expect(page).toHaveURL(/#\/setup$/);
});

test('someone with a workspace sees Open Svaa, which opens their Home', async ({ page }) => {
  await seed(page, { onboarded: true });
  await page.goto('/');
  await expect(page.getByRole('banner').getByRole('link', { name: 'Log in' })).toHaveCount(0);
  await page.getByRole('banner').getByRole('link', { name: 'Open Svaa' }).click();
  await expect(page).toHaveURL(/#\/home$/);
  await expect(page.getByRole('navigation', { name: 'Workspace' })).toBeVisible();
});

test('the header reaches every page, and each page says what it is', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Site' });
  for (const [name, title] of [['Features', /Everything you need to run several projects at once/], ['Pricing', /Start free/], ['About', /We changed the workspace instead/], ['Blog', /doesn’t start neatly/]] as const) {
    await nav.getByRole('link', { name }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(title);
    await expect(nav.getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
    expect(await page.evaluate(() => scrollY)).toBe(0); // a new page starts at its top
  }
  await page.getByRole('link', { name: 'Svaa, landing page' }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('straight lines');
});

test('on a phone the menu opens, moves between pages and closes with Escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const open = page.getByRole('button', { name: 'Open menu' });
  await open.click();
  const menu = page.getByRole('navigation', { name: 'Site menu' });
  await menu.getByRole('link', { name: 'Pricing' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Start free');
  await expect(menu).toHaveCount(0);
  await open.click();
  await expect(menu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await expect(open).toBeFocused();
});

test('Home: the loose pieces settle into projects, and nothing after that is tied to the scroll', async ({ page }) => {
  await seed(page, { motion: 'full' });
  await page.goto('/');
  const stage = page.locator('.gather-stage');
  await expect(stage).toHaveAttribute('data-phase', 'start');
  for (const screens of [1, 1.95]) { await page.evaluate((n) => scrollTo(0, n * innerHeight), screens); await page.waitForTimeout(120); }
  await expect(stage).toHaveAttribute('data-phase', 'end');
  await expect(page.locator('.lane-next').first()).toContainText('Add the churn slide');
  // The opening is the only part of the page that holds still while you scroll.
  expect(await page.evaluate(() => [...document.querySelectorAll('main *')].filter((el) => getComputedStyle(el).position === 'sticky').map((el) => el.className))).toEqual(['gather-stage']);
  await page.evaluate(() => scrollTo(0, 0));
  await expect(stage).toHaveAttribute('data-phase', 'start');
});

for (const width of [1440, 390]) {
  test(`Home: every claim in an answer is proven by its source, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await seed(page, { motion: 'full' });
    await page.goto('/');
    const asks = page.getByRole('group', { name: 'Ask about your projects' });
    const answer = page.locator('.ak-answer');
    const lit = page.locator('.ak-thing[data-lit]');
    await asks.scrollIntoViewIfNeeded();
    const proofs = [
      ['Why did we choose the second design?', ['Meera found it quieter', 'It feels quieter.'], ['guests come back for the quiet', 'The quiet'], ['it’s ready before summer', 'Second design ready']],
      ['What is the pitch deck missing?', ['Churn by customer size', 'churn by customer size.'], ['a customer’s story to open with', 'start the pitch with a customer!'], ['revenue since December', 'Revenue stops at December']],
      ['What’s holding up Singapore?', ['Arjun needs the final price', 'we agree the price.'], ['four customers still need a call', '4 left to call'], ['your signature is missing', 'Not signed yet']],
    ] as const;
    for (const [question, ...claims] of proofs) {
      await asks.getByRole('button', { name: question }).click();
      await expect(page.locator('.ak-thing')).toHaveCount(3);
      if (width > 999) await expect(page.locator('.ak-threads path')).toHaveCount(3);
      for (const [claim, proof] of claims) {
        const button = answer.getByRole('button', { name: new RegExp(`^${claim}`) });
        if ((await button.getAttribute('aria-pressed')) !== 'true') await button.click();
        await page.mouse.move(0, 0);
        await expect(button).toHaveAttribute('aria-pressed', 'true');
        await expect(lit).toHaveCount(1);
        await expect(lit.locator('mark, .raw-hand')).toHaveText(proof);
      }
    }
  });

  test(`Home: each call lands in its own project, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await seed(page, { motion: 'full' });
    await page.goto('/');
    await page.locator('.tk-stage').evaluate((n) => n.scrollIntoView({ block: 'start', behavior: 'instant' }));
    const rows = page.locator('.tk-row');
    await expect(rows).toHaveCount(3);
    for (const [i, [from, project, kept]] of ([
      ['Investor call', 'Series A round', 'Add churn by customer size'],
      ['Call with Meera', 'Hotel rebrand', 'Going with the second design'],
      ['Voice note from a taxi', 'Singapore launch', 'Launch with hotels first'],
    ] as const).entries()) {
      await expect(rows.nth(i).getByText(from)).toBeVisible();
      await expect(rows.nth(i).getByRole('heading', { name: project })).toBeVisible();
      await expect(rows.nth(i).getByText(kept)).toBeVisible();
      await expect(rows.nth(i).locator('.tk-to')).toHaveCSS('opacity', '1');
    }
  });
}

const styles = [
  ['Lightning Starter', 'Give me something I can finish.', 'Quick wins'],
  ['Deep Diver', 'Let me get back into it.', 'Sell the silence, not the rooms.'],
  ['Branching Thinker', 'Show me what connects.', 'Could they all be hotels?'],
  ['Visual Mapper', 'I need to see all of it.', 'mood-board.jpg'],
  ['Gentle Organizer', 'Just one thing, please.', 'The rest can wait.'],
] as const;

test('Home: the work styles open one after another by themselves, until someone chooses', async ({ page }) => {
  await seed(page, { motion: 'full' });
  await page.goto('/');
  const row = page.locator('.mi-row');
  const strip = (name: string) => row.getByRole('button', { name: new RegExp(`^${name}`) });
  await row.evaluate((n) => n.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(strip('Lightning Starter')).toHaveAttribute('aria-expanded', 'true');
  // Closed panels still say what each mind asks for.
  for (const [name, quote] of styles.slice(1)) await expect(strip(name)).toContainText(quote);
  await expect(strip('Deep Diver')).toHaveAttribute('aria-expanded', 'true', { timeout: 12_000 });
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.locator('.mi-time')).toHaveCount(0);
  await page.getByRole('button', { name: 'Play all five' }).click();
  await expect(page.locator('.mi-time')).toHaveCount(1);
  for (const [name, quote, shown] of [...styles].reverse()) {
    await strip(name).click();
    await expect(strip(name)).toHaveAttribute('aria-expanded', 'true');
    await expect(row.locator('[aria-expanded="true"]')).toHaveCount(1);
    const open = row.locator('.mi-mind[data-open] .mi-body');
    await expect(open.getByText(quote)).toBeVisible();
    await expect(open.getByText(shown)).toBeVisible();
    await expect(page.locator('.mi-time')).toHaveCount(0); // choosing stops the panels moving on their own
  }
});

test('Home: on a phone the work styles swipe, with nothing to open', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page, { motion: 'full' });
  await page.goto('/');
  const row = page.getByRole('group', { name: 'Five work styles' });
  const minds = row.locator('.mi-mind');
  await row.evaluate((n) => n.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(row.getByRole('button')).toHaveCount(0);
  for (const [i, [name, quote, shown]] of styles.entries()) {
    await expect(minds.nth(i).getByRole('heading', { name })).toBeVisible();
    await expect(minds.nth(i).getByText(quote)).toBeVisible();
    if (i) await expect(minds.nth(i).getByText(shown)).toBeVisible(); // quick wins drop their label on a phone
  }
  await expect(minds.nth(1)).toBeInViewport(); // the next one shows at the edge
  await row.evaluate((n) => n.scrollTo({ left: n.scrollWidth, behavior: 'instant' }));
  await expect(minds.nth(4)).toBeInViewport({ ratio: 0.9 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test('Home: with motion off nothing is pinned and everything is simply there', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page, { motion: 'off' });
  await page.goto('/');
  await expect(page.locator('.gather-still')).toBeVisible();
  await expect(page.locator('.frag')).toHaveCount(0);
  // No empty scroll distance left behind: the scene is as tall as what is in it.
  expect(await page.evaluate(() => document.querySelector<HTMLElement>('.gather')!.offsetHeight - document.querySelector<HTMLElement>('.gather-stage')!.offsetHeight)).toBe(0);
  for (const thing of await page.locator('.tk-said, .tk-to, .ak-thing, .mi-mind').all()) await expect(thing).toBeVisible();
  await expect(page.locator('.mi-time, .mi-play')).toHaveCount(0);
});

test('Home v2: the thread is drawn through the thoughts to the next step', async ({ page }) => {
  await seed(page, { motion: 'full' });
  await page.goto('/#/v2');
  await expect(page.locator('.night.drawn')).toBeVisible();
  await expect(page.locator('.sky-card-body')).toHaveCSS('opacity', '1', { timeout: 9000 });
  await expect(page.locator('.sky-card-body')).toContainText('Pick the launch headline');
  await page.getByRole('button', { name: 'See how it works' }).click();
  await expect(page.getByRole('heading', { name: /From a passing thought/ })).toBeInViewport();
});

test('Home v2: each work style gets its own Home', async ({ page }) => {
  await seed(page, { motion: 'off' });
  await page.goto('/#/v2');
  const styles = page.getByRole('group', { name: 'See Home for a work style' });
  await styles.getByRole('button', { name: /Deep Diver/ }).click();
  await expect(styles.getByRole('button', { name: /Deep Diver/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('img', { name: /Home for a Deep Diver/ })).toBeVisible();
});

test('features: Notetaker comes first, and each note it keeps sits beside the words it came from', async ({ page }) => {
  await seed(page, { motion: 'full' });
  await page.goto('/#/features');
  await expect(page.getByRole('heading', { level: 2 }).first()).toContainText('Notetaker listens');
  const call = page.locator('.ft-call');
  await call.scrollIntoViewIfNeeded();
  for (const [said, kept] of [
    ['The second one.', 'Going with the second design'],
    ['I’ll send you the final design on Monday.', 'Send Meera the final design'],
    ['menus and door signs match it', 'Match the menus and door signs'],
    ['when does the printer need it?', 'Ask the printer for the deadline'],
  ]) {
    const row = call.getByRole('listitem').filter({ hasText: said });
    await expect(row.locator('mark')).toHaveText(said);
    await expect(row.locator('.ft-kept')).toContainText(kept);
    await expect(row.locator('.ft-kept')).toHaveCSS('opacity', '1'); // it has played to the end
  }
  // The thread that ran down the old page is gone.
  await expect(page.locator('.thread, .chapter')).toHaveCount(0);
});

test('features: the names under the header jump to each part and follow the reading', async ({ page }) => {
  await seed(page, { motion: 'off' });
  for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(size);
    await page.goto('/#/features');
    const index = page.getByRole('navigation', { name: 'On this page' });
    for (const [name, title] of [['Ideas', /Say it now/], ['Planning', /Drop in the mess/], ['Canvas and views', /One project, four ways/], ['Svaa AI', /Ask Svaa AI/], ['Home and sharing', /Home opens/], ['Full list', /And the full list/], ['Notetaker', /Notetaker listens/]] as const) {
      await index.getByRole('button', { name, exact: true }).click();
      await expect(index.getByRole('button', { name, exact: true })).toHaveAttribute('aria-current', 'true');
      const heading = page.getByRole('heading', { level: 2, name: title });
      await expect(heading).toBeInViewport();
      // The title is never hidden under the bar.
      expect((await heading.boundingBox())!.y).toBeGreaterThan(await index.locator('div').evaluate((e) => e.getBoundingClientRect().bottom));
    }
  }
});

test('features: the same six things, shown four ways', async ({ page }) => {
  await seed(page, { motion: 'off' });
  await page.goto('/#/features');
  const views = page.getByRole('group', { name: 'Show Hotel rebrand as' });
  const stage = page.locator('.ft-stage');
  for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }, { width: 320, height: 640 }]) {
    await page.setViewportSize(size);
    for (const name of ['Canvas', 'Mind map', 'Steps', 'Document']) {
      await views.getByRole('button', { name }).click();
      await expect(views.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
      await expect(stage.getByRole('listitem')).toHaveCount(6);
      // Nothing overlaps and nothing leaves the sheet.
      const clash = await stage.evaluate((el) => {
        const all = el.getBoundingClientRect();
        const boxes = [...el.querySelectorAll('li')].map((li) => li.getBoundingClientRect());
        return boxes.some((a, i) => a.left < all.left || a.right > all.right || a.top < all.top || a.bottom > all.bottom
          || boxes.some((b, j) => j > i && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom));
      });
      expect(clash, `${name} at ${size.width}`).toBe(false);
    }
  }
});

test('features: Svaa AI answers each question and says where it looked', async ({ page }) => {
  await page.goto('/#/features');
  for (const [question, answer, source] of [
    ['What did we decide with Meera?', 'the second design', 'Call with Meera, 2:16'],
    ['Where is the partner contract?', 'Singapore launch', 'partner_contract.pdf'],
    ['What should I do next?', 'Send Meera the final design', 'Call with Meera, 9:41'],
    ['Catch me up on the Series A round.', 'Add the churn slide', 'Investor call, Thursday'],
  ]) {
    await page.getByRole('button', { name: question }).click();
    const reply = page.locator('.ft-answer');
    for (const text of [question, answer, source]) await expect(reply).toContainText(text);
  }
});

test('features: the full list is open on a wide screen and folds on a phone', async ({ page }) => {
  await seed(page, { motion: 'off' });
  await page.goto('/#/features');
  const list = page.locator('#full-list');
  await expect(list.getByText('Around 100 languages')).toBeVisible();
  await expect(list.getByRole('heading', { level: 3 })).toHaveCount(8);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(list.getByText('Around 100 languages')).toBeHidden();
  await list.getByText('Notetaker', { exact: true }).click();
  await expect(list.getByText('Around 100 languages')).toBeVisible();
});

test('the browser tab shows the Svaa mark', async ({ page }) => {
  await page.goto('/');
  for (const icon of await page.locator('link[rel*="icon"]').all()) {
    const file = await page.request.get((await icon.getAttribute('href'))!);
    expect(file.headers()['content-type']).toContain('image/');
  }
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', /favicon\.svg$/);
});

test('pricing: every plan shows its whole price at once, the free one starts and the paid ones say coming soon', async ({ page }) => {
  await page.goto('/#/pricing');
  for (const [plan, ...words] of [
    ['Starter', '$0', 'No card needed', 'Up to three projects at a time'],
    ['Pro', '$9', 'or $79 a year, saving you $29', 'As many projects as you run'],
    ['Founding member', '$79', 'The same as one year of Pro', 'First 100 people'],
  ]) for (const text of words) await expect(page.getByRole('article', { name: plan, exact: true })).toContainText(text);
  // The calculator and the sentence under the title are gone.
  await expect(page.getByRole('slider')).toHaveCount(0);
  await expect(page.getByText(/One simple plan for trying it/)).toHaveCount(0);
  await page.getByText('Can I cancel Pro at any time?').click();
  await expect(page.getByText(/Pro stays on until the end of the period/)).toBeVisible();
  await page.getByRole('article', { name: 'Pro', exact: true }).getByRole('link', { name: 'Start with Pro' }).click();
  await expect(page).toHaveURL(/#\/coming-soon$/);
  await page.goBack();
  await page.getByRole('article', { name: 'Starter', exact: true }).getByRole('link', { name: 'Start free' }).click();
  await expect(page).toHaveURL(/#\/setup$/);
});

for (const width of [1440, 390, 320]) {
  test(`pricing: what changes on Pro is readable without sideways scrolling at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/#/pricing');
    const rows = page.getByRole('region', { name: /What changes when you move to Pro/ }).getByRole('listitem');
    await expect(rows).toHaveCount(6);
    await rows.first().scrollIntoViewIfNeeded();
    for (const [i, from, to] of [[0, '3', 'Unlimited'], [3, 'One project', 'All your projects'], [4, 'Notes and links', 'Files up to 50 MB']] as const) {
      for (const value of [from, to]) {
        const cell = rows.nth(i).getByRole('paragraph').filter({ hasText: value }).last();
        await expect(cell).toBeVisible();
        const box = (await cell.boundingBox())!;
        expect(box.x, value).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, value).toBeLessThanOrEqual(width - 15);
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });
}

test('blog: filter by topic, open a post and come back', async ({ page }) => {
  await page.goto('/#/blog');
  await page.getByRole('button', { name: 'Building Svaa' }).click();
  await expect(page.getByRole('article')).toHaveCount(2);
  await page.getByRole('link', { name: 'We forgot to cap AI credits' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('We forgot to cap AI credits');
  await expect(page).toHaveTitle('We forgot to cap AI credits · Svaa');
  await page.getByRole('link', { name: 'All posts' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Notes on work');
});

test('a post that does not exist says so, with a way back', async ({ page }) => {
  await page.goto('/#/blog/no-such-post');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('We couldn’t find that post.');
  await page.getByRole('link', { name: 'All posts' }).click();
  await expect(page).toHaveURL(/#\/blog$/);
});

for (const theme of ['light', 'dark']) {
  test(`every page passes axe in ${theme}`, async ({ page }) => {
    await seed(page, { theme, motion: 'off' });
    for (const path of pages) {
      await page.goto(path);
      await expect(page.locator('h1')).toBeVisible();
      const result = await new AxeBuilder({ page }).withTags(tags).analyze();
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`), path).toEqual([]);
    }
  });
}

test('every page fits 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of pages) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320);
  }
});
