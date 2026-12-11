import { test, expect, DUNE } from './openlibrary.js';

// Book details on each row (#32, BOOK-03). Every Open Library request is answered from e2e/fixtures/
// by the guard in ./openlibrary.js, which fails the test on any request it did not answer.

const DUNE_COVER = 'https://covers.openlibrary.org/b/id/11481354-M.jpg?default=false';
const rows = (page) => page.locator('#books li');
const row = (page, title) => rows(page).filter({ has: page.getByLabel(`Read ${title}`, { exact: true }) });
const viewLink = (page, title) => page.getByRole('link', { name: `View ${title} on Open Library`, exact: true });
const clearButton = (page, title) => page.getByRole('button', { name: `Clear details for ${title}`, exact: true });
const findButton = (page, title) => page.getByRole('button', { name: `Find details for ${title}`, exact: true });
const star = (page, title, n) => page.getByRole('button', { name: `Rate ${title} ${n} ${n === 1 ? 'star' : 'stars'}`, exact: true });

// Seeds `books` before the page reads them. A string is stored as is, anything else as JSON.
async function seed(page, books) {
  await page.goto('/');
  await page.evaluate((b) => {
    localStorage.clear();
    localStorage.setItem('books', typeof b === 'string' ? b : JSON.stringify(b));
  }, books);
  await page.reload();
}

const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('books') || '[]'));
const rawBooks = (page) => page.evaluate(() => localStorage.getItem('books'));
const errorsOn = (page) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e));
  return errors;
};
const box = async (locator) => {
  const b = await locator.boundingBox();
  expect(b).not.toBeNull();
  return b;
};

const dune = (extra = {}) => ({ id: 'dune', title: 'Dune', read: false, details: DUNE, ...extra });

test('H1 a book with details shows checkbox, cover, title, details line, the two buttons, stars and Remove, in that order', async ({ page }) => {
  await seed(page, [dune()]);
  const li = row(page, 'Dune');
  const order = await li.evaluate((el) => {
    const parts = [...el.children].map((c) => c.tagName.toLowerCase() + (c.className ? `.${c.className.split(' ').join('.')}` : ''));
    const block = el.querySelector('.title-block');
    const inBlock = [...block.querySelectorAll('.title, .details-line, a, button')].map((c) => c.textContent);
    return { parts, inBlock };
  });
  expect(order.parts).toEqual(['input', 'img.cover', 'div.title-block', 'div.stars', 'button']);
  expect(order.inBlock).toEqual(['Dune', 'Frank Herbert · 1965', 'View on Open Library', 'Clear details']);
  const img = li.locator('img.cover');
  await expect(img).toHaveAttribute('src', DUNE_COVER);
  await expect.poll(() => img.evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
  const b = await box(img);
  expect([b.width, b.height]).toEqual([40, 60]);
  await expect(li.getByRole('button', { name: 'Remove Dune', exact: true })).toBeVisible();
});

test('H2 View on Open Library links to the work and opens it in a new tab', async ({ page }) => {
  await seed(page, [dune()]);
  const link = viewLink(page, 'Dune');
  await expect(link).toHaveAttribute('href', 'https://openlibrary.org/works/OL893414W');
  await expect(link).toHaveAttribute('target', '_blank');
  const rel = (await link.getAttribute('rel')).split(/\s+/);
  expect(rel).toContain('noopener');
  expect(rel).toContain('noreferrer');
});

test('H3 Clear details on a read, rated Dune → stored without details, plain row, Find details for Dune focused', async ({ page }) => {
  await seed(page, [dune({ read: true, rating: 4 })]);
  await clearButton(page, 'Dune').click();
  const [book] = await stored(page);
  expect(book).toEqual({ id: 'dune', title: 'Dune', read: true, rating: 4 });
  expect('details' in book).toBe(false);
  await expect(row(page, 'Dune').locator('.cover')).toHaveCount(0);
  await expect(row(page, 'Dune').locator('.details-line')).toHaveCount(0);
  await expect(findButton(page, 'Dune')).toBeFocused();
});

test('H4 Clear details on one of two books leaves the other\'s details and row as they were', async ({ page }) => {
  const emma = { id: 'emma', title: 'Emma', read: false, details: { key: '/works/OL66554W', authors: ['Jane Austen'], year: 1815, coverId: 6979861 } };
  await seed(page, [dune(), emma]);
  const before = await row(page, 'Emma').innerHTML();
  await clearButton(page, 'Dune').click();
  const books = await stored(page);
  expect(books[1]).toEqual(emma);
  expect('details' in books[0]).toBe(false);
  expect(await row(page, 'Emma').innerHTML()).toBe(before);
});

test('F1 details without coverId → a 40×60 placeholder box and no <img> in the row', async ({ page }) => {
  const { coverId, ...noCover } = DUNE;
  await seed(page, [dune({ details: noCover })]);
  const li = row(page, 'Dune');
  await expect(li.locator('img')).toHaveCount(0);
  const b = await box(li.locator('div.cover'));
  expect([b.width, b.height]).toEqual([40, 60]);
  expect(await li.locator('div.cover').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(231, 227, 218)');
});

test('F2 a cover answered 404 → the placeholder in the same 40×60 place, no broken image, no page error', async ({ page }) => {
  const errors = errorsOn(page);
  await seed(page, [dune({ details: { ...DUNE, coverId: 999 } })]);
  const li = row(page, 'Dune');
  await expect(li.locator('div.cover')).toHaveCount(1);
  await expect(li.locator('img')).toHaveCount(0);
  const b = await box(li.locator('div.cover'));
  expect([b.width, b.height]).toEqual([40, 60]);
  expect(await page.locator('img').evaluateAll((imgs) => imgs.filter((i) => i.naturalWidth === 0).length)).toBe(0);
  expect(errors).toEqual([]);
});

test('F3 malformed details show as before and the stored books stay byte for byte', async ({ page }) => {
  const books = [
    { id: 'a', title: 'A', read: false, details: { key: 'x' } },
    { id: 'b', title: 'B', read: false, details: 'x' },
    { id: 'c', title: 'C', read: false, details: [] },
    { id: 'd', title: 'D', read: false, details: null },
    { id: 'e', title: 'E', read: false, details: { key: '.evil.com/works/OL1W' } },
  ];
  const raw = JSON.stringify(books);
  await seed(page, raw);
  await expect(rows(page)).toHaveCount(5);
  for (const t of ['A', 'B', 'C', 'D', 'E']) {
    const li = row(page, t);
    await expect(li.locator('.title')).toHaveText(t);
    await expect(li.locator('.stars')).toHaveCount(1);
    await expect(li.getByRole('button', { name: `Remove ${t}`, exact: true })).toBeVisible();
  }
  await expect(page.locator('#books .cover, #books .details-line')).toHaveCount(0);
  // BOOK-05: a row without usable details shows Find details under its title, and nothing else in the title block.
  for (const t of ['A', 'B', 'C', 'D', 'E']) {
    await expect(row(page, t).locator('.title-block a, .title-block button')).toHaveText(['Find details']);
  }
  expect(await rawBooks(page)).toBe(raw);
});

test('F4 a coverId that is an address and an extra coverUrl field → placeholder, no request off the stack', async ({ page }) => {
  const hosts = [];
  page.on('request', (r) => hosts.push(new URL(r.url()).hostname));
  await seed(page, [dune({ details: { ...DUNE, coverId: 'https://evil.com/x.jpg', coverUrl: 'https://evil.com/y.jpg' } })]);
  const li = row(page, 'Dune');
  await expect(li.locator('div.cover')).toHaveCount(1);
  await expect(li.locator('img')).toHaveCount(0);
  await page.waitForLoadState('networkidle');
  // The page's own origin and its API both run on localhost (playwright.config.js).
  expect(hosts.filter((h) => h !== 'localhost')).toEqual([]);
});

test('F5 markup in a title or author shows as text and creates no element', async ({ page }) => {
  const title = '<img src=x onerror=window.__x=1>';
  await seed(page, [{ id: 'x', title, read: false, details: { key: '/works/OL1W', authors: ['<b>Frank</b>'] } }]);
  const li = rows(page).first();
  await expect(li.locator('.title')).toHaveText(title);
  await expect(li.locator('.details-line')).toHaveText('<b>Frank</b>');
  await expect(li.locator('b')).toHaveCount(0);
  await expect(li.locator('img')).toHaveCount(0);
  expect(await page.evaluate(() => window.__x)).toBeUndefined();
  await expect(viewLink(page, title)).toHaveCount(1);
  await expect(clearButton(page, title)).toHaveCount(1);
});

test('E1 no authors and no year → no details line; cover and both buttons still shown', async ({ page }) => {
  await seed(page, [dune({ details: { key: '/works/OL893414W', authors: [], coverId: 11481354 } })]);
  const li = row(page, 'Dune');
  await expect(li.locator('.details-line')).toHaveCount(0);
  await expect(li.locator('img.cover')).toBeVisible();
  await expect(viewLink(page, 'Dune')).toBeVisible();
  await expect(clearButton(page, 'Dune')).toBeVisible();
});

test('E2 five authors and a year → "Ursula K. Le Guin, Brian Attebery and 3 more · 2016"', async ({ page }) => {
  const authors = ['Ursula K. Le Guin', 'Brian Attebery', 'Karen Joy Fowler', 'Jim Kelly', 'Sheree R. Thomas'];
  await seed(page, [dune({ details: { key: '/works/OL1W', authors, year: 2016 } })]);
  await expect(row(page, 'Dune').locator('.details-line')).toHaveText('Ursula K. Le Guin, Brian Attebery and 3 more · 2016');
});

test('E3 year only → "1965"; one author only → "Frank Herbert"', async ({ page }) => {
  await seed(page, [
    { id: 'y', title: 'Year', read: false, details: { key: '/works/OL1W', year: 1965 } },
    { id: 'a', title: 'Author', read: false, details: { key: '/works/OL2W', authors: ['Frank Herbert'] } },
  ]);
  await expect(row(page, 'Year').locator('.details-line')).toHaveText('1965');
  await expect(row(page, 'Author').locator('.details-line')).toHaveText('Frank Herbert');
});

test('E4 390 px: stars on their own line, the buttons under the details line, Clear details not on Remove\'s line', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page, [dune()]);
  const li = row(page, 'Dune');
  const block = await box(li.locator('.title-block'));
  const stars = await box(li.locator('.stars'));
  const line = await box(li.locator('.details-line'));
  const view = await box(viewLink(page, 'Dune'));
  const clear = await box(clearButton(page, 'Dune'));
  const remove = await box(li.getByRole('button', { name: 'Remove Dune', exact: true }));
  expect(stars.y).toBeGreaterThanOrEqual(block.y + block.height);
  expect(view.y).toBeGreaterThanOrEqual(line.y + line.height);
  expect(clear.y).toBeGreaterThanOrEqual(line.y + line.height);
  // Remove sits on the title's line, to the right of the title block; Clear details is lines below it.
  expect(clear.y).toBeGreaterThan(remove.y + remove.height / 2);
  expect(remove.x).toBeGreaterThanOrEqual(block.x + block.width);
});

test('E5 320 px with a 200-character title and author → wraps in the row, nothing scrolls sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const long = 'W'.repeat(200);
  await seed(page, [{ id: 'l', title: long, read: false, details: { key: '/works/OL1W', authors: ['A'.repeat(200)], coverId: 11481354 } }]);
  await expect(rows(page)).toHaveCount(1);
  const fits = await page.evaluate(() => {
    const doc = document.documentElement;
    const li = document.querySelector('#books li');
    return doc.scrollWidth <= doc.clientWidth && li.scrollWidth <= li.clientWidth;
  });
  expect(fits).toBe(true);
});

test('E6 a held-back cover: the 40×60 box is there before and after, and the title does not move', async ({ page }) => {
  let release;
  const gate = new Promise((r) => { release = r; });
  let held;
  const asked = new Promise((r) => { held = r; });
  await page.route(DUNE_COVER, async (route) => {
    held();
    await gate;
    await route.fallback();
  });
  await seed(page, [dune()]);
  await asked;
  const li = row(page, 'Dune');
  const img = li.locator('img.cover');
  const coverBefore = await box(img);
  const titleBefore = await box(li.locator('.title'));
  expect([coverBefore.width, coverBefore.height]).toEqual([40, 60]);
  release();
  await expect.poll(() => img.evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
  const coverAfter = await box(img);
  expect(coverAfter).toEqual(coverBefore);
  expect(await box(li.locator('.title'))).toEqual(titleBefore);
});

test('E7 a read book with details: only the title is struck through', async ({ page }) => {
  await seed(page, [dune({ read: true })]);
  const li = row(page, 'Dune');
  const deco = (loc) => loc.evaluate((el) => getComputedStyle(el).textDecorationLine);
  expect(await deco(li.locator('.title'))).toContain('line-through');
  expect(await deco(li.locator('.details-line'))).not.toContain('line-through');
  expect(await deco(viewLink(page, 'Dune'))).not.toContain('line-through');
  expect(await deco(clearButton(page, 'Dune'))).not.toContain('line-through');
});

test('E8 two books titled Dune, one with details → each row\'s buttons act on their own book', async ({ page }) => {
  await seed(page, [{ id: 'plain', title: 'Dune', read: false }, dune({ id: 'rich' })]);
  const withDetails = rows(page).nth(1);
  await withDetails.getByRole('checkbox').check();
  let books = await stored(page);
  expect(books.map((b) => b.read)).toEqual([false, true]);
  await rows(page).nth(1).getByRole('button', { name: 'Clear details for Dune', exact: true }).click();
  books = await stored(page);
  expect(books[0]).toEqual({ id: 'plain', title: 'Dune', read: false });
  expect(books[1]).toEqual({ id: 'rich', title: 'Dune', read: true });
  await expect(rows(page).nth(1).getByRole('button', { name: 'Find details for Dune', exact: true })).toBeFocused();
  await expect(rows(page).nth(0).getByRole('button', { name: 'Find details for Dune', exact: true })).not.toBeFocused();
});

test('E9 sort by rating keeps each row\'s cover and details in sorted order', async ({ page }) => {
  const { coverId, ...noCover } = DUNE;
  await seed(page, [
    { id: 'a', title: 'A', read: false, rating: 2, details: DUNE },
    { id: 'c', title: 'C', read: false },
    { id: 'b', title: 'B', read: false, rating: 5, details: { ...noCover, authors: ['Someone'], year: 2000 } },
  ]);
  await page.getByRole('checkbox', { name: 'Sort by rating', exact: true }).check();
  await expect(page.locator('#books .title')).toHaveText(['B', 'A', 'C']);
  await expect(row(page, 'B').locator('div.cover')).toHaveCount(1);
  await expect(row(page, 'B').locator('.details-line')).toHaveText('Someone · 2000');
  await expect(row(page, 'A').locator('img.cover')).toHaveAttribute('src', DUNE_COVER);
  await expect(row(page, 'A').locator('.details-line')).toHaveText('Frank Herbert · 1965');
  await expect(row(page, 'C').locator('.cover')).toHaveCount(0);
});

test('I1 Clear details, then reload → the book stays without details', async ({ page }) => {
  await seed(page, [dune()]);
  await clearButton(page, 'Dune').click();
  await page.reload();
  await expect(row(page, 'Dune')).toHaveCount(1);
  await expect(row(page, 'Dune').locator('.cover')).toHaveCount(0);
  expect('details' in (await stored(page))[0]).toBe(false);
});

test('I2 toggle read and rate a book with malformed details, then reload → its stored details are unchanged', async ({ page }) => {
  await seed(page, [{ id: 'm', title: 'Mal', read: false, details: { key: 'x', authors: 'nope' } }]);
  await page.getByLabel('Read Mal', { exact: true }).check();
  await star(page, 'Mal', 3).click();
  await page.reload();
  const [book] = await stored(page);
  expect(book).toEqual({ id: 'm', title: 'Mal', read: true, rating: 3, details: { key: 'x', authors: 'nope' } });
});

test('I3 Clear details pressed twice fast → no error, cleared once, other fields kept', async ({ page }) => {
  const errors = errorsOn(page);
  await seed(page, [dune({ read: true, rating: 2 })]);
  await clearButton(page, 'Dune').evaluate((b) => { b.click(); b.click(); });
  expect(await stored(page)).toEqual([{ id: 'dune', title: 'Dune', read: true, rating: 2 }]);
  expect(errors).toEqual([]);
});

test('A1 the cover is alt="" and the buttons are named for their book', async ({ page }) => {
  await seed(page, [dune()]);
  await expect(row(page, 'Dune').locator('img.cover')).toHaveAttribute('alt', '');
  await expect(viewLink(page, 'Dune')).toHaveCount(1);
  await expect(clearButton(page, 'Dune')).toHaveCount(1);
});

test('A2 Tab goes Read, View, Clear details, five stars, Remove; Enter on Clear details lands on Find details for Dune', async ({ page }) => {
  await seed(page, [dune()]);
  await page.getByLabel('Read Dune', { exact: true }).focus();
  const order = [viewLink(page, 'Dune'), clearButton(page, 'Dune'), ...[1, 2, 3, 4, 5].map((n) => star(page, 'Dune', n)),
    page.getByRole('button', { name: 'Remove Dune', exact: true })];
  for (const target of order) {
    await page.keyboard.press('Tab');
    await expect(target).toBeFocused();
  }
  await page.getByLabel('Read Dune', { exact: true }).focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(clearButton(page, 'Dune')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(row(page, 'Dune').locator('.cover')).toHaveCount(0);
  await expect(findButton(page, 'Dune')).toBeFocused();
});

test('A3 View on Open Library and Clear details are at least 24×24 and show the 2 px focus outline', async ({ page }) => {
  await seed(page, [dune()]);
  await page.getByLabel('Read Dune', { exact: true }).focus();
  for (const target of [viewLink(page, 'Dune'), clearButton(page, 'Dune')]) {
    const b = await box(target);
    expect(b.width).toBeGreaterThanOrEqual(24);
    expect(b.height).toBeGreaterThanOrEqual(24);
    await page.keyboard.press('Tab');
    await expect(target).toBeFocused();
    const outline = await target.evaluate((el) => { const s = getComputedStyle(el); return [s.outlineStyle, s.outlineWidth, s.outlineColor]; });
    expect(outline).toEqual(['solid', '2px', 'rgb(29, 78, 216)']);
  }
});

test('P1 300 books with details draw within 1 s, covers are lazy, and rating the last shows within 500 ms', async ({ page }) => {
  const books = Array.from({ length: 300 }, (_, i) => ({
    id: `b${i}`, title: `Book ${i}`, read: false,
    details: { key: `/works/OL${i + 1}W`, authors: ['Frank Herbert'], year: 1965, coverId: i % 2 ? 11481354 : 6979861 },
  }));
  await seed(page, books);
  await page.reload({ waitUntil: 'commit' });
  // Timed inside the page, so the test runner's round trips under a parallel run don't count:
  // performance.now() runs from the start of this navigation.
  const drawnAt = await (await page.waitForFunction(
    () => document.querySelectorAll('#books li').length === 300 && performance.now(),
    null, { polling: 'raf', timeout: 5000 },
  )).jsonValue();
  expect(drawnAt).toBeLessThan(1000);
  expect(await page.locator('#books img.cover').evaluateAll((imgs) => imgs.every((i) => i.loading === 'lazy'))).toBe(true);
  // render() redraws in the click, so the redrawn star is pressed once click() returns.
  const rated = await page.evaluate(() => {
    const name = 'Rate Book 299 4 stars';
    const find = () => [...document.querySelectorAll('#books button.star')].find((b) => b.getAttribute('aria-label') === name);
    const t = performance.now();
    find().click();
    return { ms: performance.now() - t, pressed: find().getAttribute('aria-pressed') };
  });
  expect(rated.pressed).toBe('true');
  expect(rated.ms).toBeLessThan(500);
  await expect(star(page, 'Book 299', 4)).toHaveAttribute('aria-pressed', 'true');
});
