import { test, expect, DUNE } from './openlibrary.js';

// Find details on books without details (#34, BOOK-05). Every search.json request is answered by the `search`
// fixture from e2e/fixtures/ (or held until the test releases it); the guard in ./openlibrary.js fails a test on
// any Open Library request nothing answered.

const DUNE_FIXTURE = { fixture: 'search-dune.json' };
const EMPTY = { fixture: 'search-empty.json' };
const searchUrl = (title) =>
  `https://openlibrary.org/search.json?title=${encodeURIComponent(title)}&fields=key,title,author_name,first_publish_year,cover_i&limit=5`;

const addField = (page) => page.getByLabel('Book title');
const panel = (page) => page.locator('#matches');
const heading = (page) => page.locator('#matches-heading');
const status = (page) => page.locator('#matches-status');
const matchButtons = (page) => panel(page).locator('button.match');
const skipButton = (page) => page.getByRole('button', { name: 'Skip details', exact: true });
const tryAgain = (page) => page.getByRole('button', { name: 'Try again', exact: true });
const rows = (page) => page.locator('#books li');
const row = (page, title) => rows(page).filter({ has: page.getByLabel(`Read ${title}`, { exact: true }) });
const findButton = (page, title) => page.getByRole('button', { name: `Find details for ${title}`, exact: true });
const viewLink = (page, title) => page.getByRole('link', { name: `View ${title} on Open Library`, exact: true });
const clearButton = (page, title) => page.getByRole('button', { name: `Clear details for ${title}`, exact: true });
const star = (page, title, n) => page.getByRole('button', { name: `Rate ${title} ${n} ${n === 1 ? 'star' : 'stars'}`, exact: true });
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('books') || '[]'));
const rawBooks = (page) => page.evaluate(() => localStorage.getItem('books'));
const LOOKING = 'Looking up…';
const FAILED = "Couldn't reach Open Library.";
const TIMEOUT = 'Open Library took too long to answer.';
const heldCount = (search, n) => expect.poll(() => search.held.length).toBe(n);
const box = async (locator) => {
  const b = await locator.boundingBox();
  expect(b).not.toBeNull();
  return b;
};

// Opens the page with `books` stored: a string as is, anything else as JSON.
async function start(page, books = [], extra = {}) {
  await page.goto('/');
  await page.evaluate(({ b, x }) => {
    localStorage.clear();
    localStorage.setItem('books', typeof b === 'string' ? b : JSON.stringify(b));
    for (const [k, v] of Object.entries(x)) localStorage.setItem(k, v);
  }, { b: books, x: extra });
  await page.reload();
}

async function add(page, title) {
  await addField(page).fill(title);
  await addField(page).press('Enter');
}

const gilead = { id: 'gilead', title: 'Gilead', read: false };
const emma = { id: 'emma', title: 'Emma', read: false };
const bareDune = { id: 'dune', title: 'Dune', read: true, rating: 3 };
const richDune = { id: 'dune', title: 'Dune', read: false, details: DUNE };

test('H1 a bare book shows "Find details for Gilead" under its title and no cover; a book with details shows none', async ({ page }) => {
  await start(page, [gilead, richDune]);
  const li = row(page, 'Gilead');
  await expect(findButton(page, 'Gilead')).toHaveText('Find details');
  await expect(li.locator('.cover')).toHaveCount(0);
  const order = await li.evaluate((el) => [...el.querySelectorAll('.title-block .title, .title-block button')].map((c) => c.textContent));
  expect(order).toEqual(['Gilead', 'Find details']);
  const title = await box(li.locator('.title'));
  const find = await box(findButton(page, 'Gilead'));
  expect(find.y).toBeGreaterThanOrEqual(title.y + title.height - 1);
  await expect(row(page, 'Dune').getByRole('button', { name: /^Find details/ })).toHaveCount(0);
});

test('H2 Find details on Gilead: heading, Looking up…, one search for the title, heading focused, panel in view', async ({ page, search }) => {
  search.answer('hold');
  await page.setViewportSize({ width: 390, height: 500 });
  const many = Array.from({ length: 30 }, (_, i) => ({ id: `b${i}`, title: `Book ${i}`, read: false, details: { key: `/works/OL${i}W` } }));
  await start(page, [...many, gilead]);
  await findButton(page, 'Gilead').scrollIntoViewIfNeeded();
  await findButton(page, 'Gilead').click();
  await expect(heading(page)).toHaveText('Matches for “Gilead” from Open Library');
  await expect(status(page)).toHaveText(LOOKING);
  await heldCount(search, 1);
  expect(search.requests).toEqual([searchUrl('Gilead')]);
  await expect(heading(page)).toBeFocused();
  await expect(panel(page)).toBeInViewport();
});

test('H3 pick the first match on a bare Dune → details stored, read and rating kept, View Dune focused', async ({ page, search }) => {
  search.answer(DUNE_FIXTURE);
  await start(page, [bareDune]);
  await findButton(page, 'Dune').click();
  await expect(matchButtons(page)).toHaveCount(5);
  await matchButtons(page).first().click();
  await expect(panel(page)).toBeHidden();
  expect(await stored(page)).toEqual([{ ...bareDune, details: { key: '/works/OL893414W', authors: ['Frank Herbert'], year: 1965, coverId: 11481354 } }]);
  await expect(row(page, 'Dune').locator('.details-line')).toHaveText('Frank Herbert · 1965');
  await expect(viewLink(page, 'Dune')).toBeFocused();
});

test('H4 Skip while loading, Escape on the heading, Escape on a match → closed, aborted, unchanged, Find details focused', async ({ page, search }) => {
  search.answer('hold');
  await start(page, [bareDune]);
  const raw = await rawBooks(page);

  await findButton(page, 'Dune').click();
  await heldCount(search, 1);
  await skipButton(page).click();
  await expect(panel(page)).toBeHidden();
  await expect.poll(() => search.aborted.length).toBe(1);
  expect(await rawBooks(page)).toBe(raw);
  await expect(findButton(page, 'Dune')).toBeFocused();

  await findButton(page, 'Dune').click();
  await heldCount(search, 2);
  await expect(heading(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
  await expect.poll(() => search.aborted.length).toBe(2);
  expect(await rawBooks(page)).toBe(raw);
  await expect(findButton(page, 'Dune')).toBeFocused();

  search.answer(DUNE_FIXTURE);
  await findButton(page, 'Dune').click();
  await expect(matchButtons(page)).toHaveCount(5);
  await matchButtons(page).nth(1).focus();
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
  expect(await rawBooks(page)).toBe(raw);
  await expect(findButton(page, 'Dune')).toBeFocused();
});

test('H5 no match after Find details reads "in Open Library."; after Add the spelling copy still shows', async ({ page, search }) => {
  search.answer(EMPTY);
  await start(page, [{ id: 'dnue', title: 'Dnue', read: false }]);
  await findButton(page, 'Dnue').click();
  await expect(status(page)).toHaveText('No match for “Dnue” in Open Library.');
  await expect(skipButton(page)).toBeVisible();
  await expect(tryAgain(page)).toBeHidden();
  await expect(matchButtons(page)).toHaveCount(0);
  await skipButton(page).click();
  await add(page, 'Dnue');
  await expect(status(page)).toHaveText('No match for “Dnue”. Check the spelling: remove the book and add it again.');
});

test('H6 Clear details on Dune → Find details for Dune shows and is focused; no search', async ({ page, search }) => {
  await start(page, [richDune]);
  await clearButton(page, 'Dune').click();
  await expect(findButton(page, 'Dune')).toBeFocused();
  await page.waitForTimeout(200);
  expect(search.requests).toEqual([]);
  await expect(panel(page)).toBeHidden();
});

test('F1 a 500 after Find details → failed, Try again sends one search, Skip then focuses Find details', async ({ page, search }) => {
  search.answer({ status: 500, body: 'oops' });
  await start(page, [gilead]);
  await findButton(page, 'Gilead').click();
  await expect(status(page)).toHaveText(FAILED);
  await expect(tryAgain(page)).toBeVisible();
  await expect(skipButton(page)).toBeVisible();
  await tryAgain(page).click();
  await expect.poll(() => search.requests.length).toBe(2);
  await expect(status(page)).toHaveText(FAILED);
  await page.waitForTimeout(200);
  expect(search.requests).toEqual([searchUrl('Gilead'), searchUrl('Gilead')]);
  await skipButton(page).click();
  await expect(findButton(page, 'Gilead')).toBeFocused();
});

test('F1 Try again keeps the opener: a none answer then reads the Find details copy', async ({ page, search }) => {
  search.answer({ status: 500, body: 'oops' });
  await start(page, [gilead]);
  await findButton(page, 'Gilead').click();
  await expect(status(page)).toHaveText(FAILED);
  search.answer(EMPTY);
  await tryAgain(page).click();
  await expect(status(page)).toHaveText('No match for “Gilead” in Open Library.');
});

test('F2 a search never answered times out at 8 s after Find details; the book is unchanged', async ({ page, search }) => {
  search.answer('hold');
  await page.clock.install();
  await start(page, [gilead]);
  const raw = await rawBooks(page);
  await findButton(page, 'Gilead').click();
  await heldCount(search, 1);
  await expect(status(page)).toHaveText(LOOKING);
  await page.clock.runFor(8000);
  await expect(status(page)).toHaveText(TIMEOUT);
  await expect(tryAgain(page)).toBeVisible();
  await expect(skipButton(page)).toBeVisible();
  expect(await rawBooks(page)).toBe(raw);
});

test('F3 malformed details: Find details shows, Skip keeps them byte for byte, a pick replaces them with clean details', async ({ page, search }) => {
  search.answer(DUNE_FIXTURE);
  const raw = JSON.stringify([{ id: 'dune', title: 'Dune', read: false, details: { key: 'x', coverId: 'http://evil' } }]);
  await start(page, raw);
  await expect(findButton(page, 'Dune')).toBeVisible();
  await expect(row(page, 'Dune').locator('.cover')).toHaveCount(0);
  await findButton(page, 'Dune').click();
  await expect(matchButtons(page)).toHaveCount(5);
  await skipButton(page).click();
  expect(await rawBooks(page)).toBe(raw);
  await findButton(page, 'Dune').click();
  await expect(matchButtons(page)).toHaveCount(5);
  await matchButtons(page).first().click();
  expect(await stored(page)).toEqual([{ id: 'dune', title: 'Dune', read: false, details: DUNE }]);
});

test('F4 markup in a title shows as text in Find details and the heading; the search URL holds only the title', async ({ page, search }) => {
  search.answer('hold');
  const title = '<img src=x onerror=window.__x=1>';
  await start(page, [{ id: 'x', title, read: false }]);
  await expect(findButton(page, title)).toHaveCount(1);
  await findButton(page, title).click();
  await expect(heading(page)).toHaveText(`Matches for “${title}” from Open Library`);
  await heldCount(search, 1);
  expect(search.requests).toEqual([searchUrl(title)]);
  expect([...new URL(search.requests[0]).searchParams.keys()]).toEqual(['title', 'fields', 'limit']);
  await expect(page.locator('#books img, #matches img')).toHaveCount(0);
  expect(await page.evaluate(() => window.__x)).toBeUndefined();
});

test('E1 loading a list with bare and malformed books sends no search until Find details', async ({ page, search, openLibrary }) => {
  search.answer('hold');
  await start(page, [gilead, emma, { id: 'm', title: 'Mal', read: false, details: { key: 'x', coverId: 'http://evil' } }, richDune]);
  await expect(rows(page)).toHaveCount(4);
  await page.waitForTimeout(300);
  expect(search.requests).toEqual([]);
  expect(openLibrary.answered.every((u) => new URL(u).hostname === 'covers.openlibrary.org')).toBe(true);
  await findButton(page, 'Emma').click();
  await heldCount(search, 1);
  expect(search.requests).toEqual([searchUrl('Emma')]);
});

test('E2 two bare books titled Dune: a pick from the second row gives only the second details', async ({ page, search }) => {
  search.answer(DUNE_FIXTURE);
  await start(page, [{ id: 'one', title: 'Dune', read: false }, { id: 'two', title: 'Dune', read: false }]);
  await rows(page).nth(1).getByRole('button', { name: 'Find details for Dune', exact: true }).click();
  await expect(matchButtons(page)).toHaveCount(5);
  await matchButtons(page).first().click();
  expect(await stored(page)).toEqual([{ id: 'one', title: 'Dune', read: false }, { id: 'two', title: 'Dune', read: false, details: DUNE }]);
  await expect(rows(page).nth(1).getByRole('link', { name: 'View Dune on Open Library', exact: true })).toBeFocused();
});

test('E3 sorted by rating: Find details on a lower row picks onto that book; its View link is focused in place', async ({ page, search }) => {
  search.answer(DUNE_FIXTURE);
  await start(page, [{ id: 'dune', title: 'Dune', read: false, rating: 1 }, { id: 'emma', title: 'Emma', read: false, rating: 5 }, { id: 'g', title: 'Gilead', read: false, rating: 3 }], { sortByRating: '1' });
  await expect(page.locator('#books .title')).toHaveText(['Emma', 'Gilead', 'Dune']);
  await findButton(page, 'Dune').click();
  await expect(matchButtons(page)).toHaveCount(5);
  await matchButtons(page).first().click();
  const books = await stored(page);
  expect(books.find((b) => b.id === 'dune').details).toEqual(DUNE);
  expect(books.filter((b) => 'details' in b)).toHaveLength(1);
  await expect(page.locator('#books .title')).toHaveText(['Emma', 'Gilead', 'Dune']);
  await expect(rows(page).nth(2).getByRole('link', { name: 'View Dune on Open Library', exact: true })).toBeFocused();
});

test('E4 Find details on the book whose Add panel is open → earlier search aborted, one new search, opener now Find details', async ({ page, search }) => {
  search.answer('hold');
  await start(page);
  await add(page, 'Dune');
  await heldCount(search, 1);
  await findButton(page, 'Dune').click();
  await heldCount(search, 2);
  await expect.poll(() => search.aborted).toEqual([searchUrl('Dune')]);
  await expect(heading(page)).toBeFocused();
  await skipButton(page).click();
  await expect(findButton(page, 'Dune')).toBeFocused();
});

test('E5 320 px with a 200-character bare title wraps without sideways scroll; at 390 px Find details is under the title, not on the stars\' line', async ({ page }) => {
  const long = 'Long'.repeat(50);
  await page.setViewportSize({ width: 320, height: 700 });
  await start(page, [{ id: 'l', title: long, read: false }]);
  const li = row(page, long);
  const find = await box(findButton(page, long));
  const title = await box(li.locator('.title'));
  expect(find.y).toBeGreaterThanOrEqual(title.y + title.height - 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

  await page.setViewportSize({ width: 390, height: 700 });
  await start(page, [gilead]);
  const f = await box(findButton(page, 'Gilead'));
  const t = await box(row(page, 'Gilead').locator('.title'));
  const s = await box(row(page, 'Gilead').locator('.stars'));
  expect(f.y).toBeGreaterThanOrEqual(t.y + t.height - 1);
  expect(f.y + f.height).toBeLessThanOrEqual(s.y + 1);
});

test('I1 Find details on Emma while Gilead is held → Gilead aborted, panel shows Emma; Gilead\'s late answer changes nothing', async ({ page, search }) => {
  search.answer('hold');
  await start(page, [gilead, emma]);
  await findButton(page, 'Gilead').click();
  await heldCount(search, 1);
  await findButton(page, 'Emma').click();
  await heldCount(search, 2);
  await expect.poll(() => search.aborted).toContain(searchUrl('Gilead'));
  await expect(heading(page)).toHaveText('Matches for “Emma” from Open Library');
  await search.held[0].release(DUNE_FIXTURE);
  await page.waitForTimeout(300);
  await expect(heading(page)).toHaveText('Matches for “Emma” from Open Library');
  await expect(status(page)).toHaveText(LOOKING);
  await expect(matchButtons(page)).toHaveCount(0);
  expect((await stored(page)).find((b) => b.id === 'gilead')).toEqual(gilead);
  await expect(findButton(page, 'Gilead')).toBeVisible();
});

test('I2 adding Dune while a Find details panel is open switches it as after Add; Skip then focuses the Add field', async ({ page, search }) => {
  search.answer('hold');
  await start(page, [gilead]);
  await findButton(page, 'Gilead').click();
  await heldCount(search, 1);
  await add(page, 'Dune');
  await heldCount(search, 2);
  await expect(heading(page)).toHaveText('Matches for “Dune” from Open Library');
  await expect.poll(() => search.aborted).toContain(searchUrl('Gilead'));
  await skipButton(page).click();
  await expect(addField(page)).toBeFocused();
});

test('I3 removing the panel\'s book closes it and aborts its search; rating or ticking another book leaves it open', async ({ page, search }) => {
  search.answer('hold');
  await start(page, [gilead, emma]);
  await findButton(page, 'Gilead').click();
  await heldCount(search, 1);
  await star(page, 'Emma', 4).click();
  await page.getByLabel('Read Emma', { exact: true }).check();
  await expect(panel(page)).toBeVisible();
  await expect(heading(page)).toHaveText('Matches for “Gilead” from Open Library');
  expect(search.aborted).toEqual([]);
  await page.getByRole('button', { name: 'Remove Gilead', exact: true }).click();
  await expect(panel(page)).toBeHidden();
  await expect.poll(() => search.aborted).toEqual([searchUrl('Gilead')]);
});

test('I4 after a pick, Skip or Escape from Find details, a held answer released changes neither page nor storage', async ({ page, search }) => {
  search.answer('hold');
  await start(page, [gilead, emma, { id: 'k', title: 'Kindred', read: false }]);

  await findButton(page, 'Gilead').click();
  await heldCount(search, 1);
  await skipButton(page).click();

  await findButton(page, 'Emma').click();
  await heldCount(search, 2);
  await page.keyboard.press('Escape');

  search.answer((url) => (url === searchUrl('Kindred') ? DUNE_FIXTURE : 'hold'));
  await findButton(page, 'Kindred').click();
  await expect(matchButtons(page)).toHaveCount(5);
  await matchButtons(page).first().click();
  await expect(panel(page)).toBeHidden();

  const raw = await rawBooks(page);
  const html = await page.locator('main').innerHTML();
  for (const held of search.held) await held.release(DUNE_FIXTURE);
  await page.waitForTimeout(300);
  expect(await rawBooks(page)).toBe(raw);
  expect(await page.locator('main').innerHTML()).toBe(html);
});

test('I5 a double-click on Find details sends one search; a double-click on Clear details clears once and sends none', async ({ page, search }) => {
  search.answer('hold');
  await start(page, [gilead, richDune]);
  await findButton(page, 'Gilead').dblclick();
  await heldCount(search, 1);
  await page.waitForTimeout(300);
  expect(search.requests).toEqual([searchUrl('Gilead')]);
  await skipButton(page).click();

  await clearButton(page, 'Dune').dblclick();
  await expect(findButton(page, 'Dune')).toBeVisible();
  await page.waitForTimeout(300);
  expect(search.requests).toEqual([searchUrl('Gilead')]);
  expect((await stored(page)).find((b) => b.id === 'dune')).toEqual({ id: 'dune', title: 'Dune', read: false });
  await expect(panel(page)).toBeHidden();
});

test('I6 reload while a Find details search is loading → panel closed, the book still bare, no search on load', async ({ page, search }) => {
  search.answer('hold');
  await start(page, [gilead]);
  await findButton(page, 'Gilead').click();
  await heldCount(search, 1);
  await page.reload();
  await expect(findButton(page, 'Gilead')).toBeVisible();
  await expect(panel(page)).toBeHidden();
  await page.waitForTimeout(300);
  expect(search.requests).toHaveLength(1);
  expect(await stored(page)).toEqual([gilead]);
});

test('A1 keyboard only: Read, Find details, five stars, Remove; Enter opens with the heading focused; Tab reaches the matches, then Skip; Enter picks', async ({ page, search }) => {
  search.answer(DUNE_FIXTURE);
  await start(page, [{ id: 'dune', title: 'Dune', read: false }]);
  await page.getByLabel('Read Dune', { exact: true }).focus();
  const order = [findButton(page, 'Dune'), ...[1, 2, 3, 4, 5].map((n) => star(page, 'Dune', n)), page.getByRole('button', { name: 'Remove Dune', exact: true })];
  for (const target of order) {
    await page.keyboard.press('Tab');
    await expect(target).toBeFocused();
  }
  await findButton(page, 'Dune').focus();
  await page.keyboard.press('Enter');
  await expect(heading(page)).toBeFocused();
  await expect(matchButtons(page)).toHaveCount(5);
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab');
    await expect(matchButtons(page).nth(i)).toBeFocused();
  }
  await page.keyboard.press('Tab');
  await expect(skipButton(page)).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(matchButtons(page).first()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(viewLink(page, 'Dune')).toBeFocused();
  expect((await stored(page))[0].details).toEqual(DUNE);
});

test('A1 keyboard only: after a failed search Tab from the heading reaches Try again, then Skip details', async ({ page, search }) => {
  search.answer({ status: 500, body: 'oops' });
  await start(page, [gilead]);
  await findButton(page, 'Gilead').focus();
  await page.keyboard.press('Enter');
  await expect(status(page)).toHaveText(FAILED);
  await expect(heading(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(tryAgain(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(skipButton(page)).toBeFocused();
});

test('A2 Find details is at least 24×24, shows the 2 px focus outline and its name holds "Find details"', async ({ page }) => {
  await start(page, [gilead]);
  const find = findButton(page, 'Gilead');
  const b = await box(find);
  expect(b.width).toBeGreaterThanOrEqual(24);
  expect(b.height).toBeGreaterThanOrEqual(24);
  await page.getByLabel('Read Gilead', { exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(find).toBeFocused();
  const outline = await find.evaluate((el) => { const s = getComputedStyle(el); return [s.outlineStyle, s.outlineWidth]; });
  expect(outline).toEqual(['solid', '2px']);
  const name = await find.getAttribute('aria-label');
  expect(name).toContain(await find.textContent());
});

test('P1 300 bare books each show Find details; Find details on the last opens the panel with Looking up…', async ({ page, search }) => {
  search.answer('hold');
  const books = Array.from({ length: 300 }, (_, i) => ({ id: `b${i}`, title: `Book ${i}`, read: false }));
  await start(page, books);
  await expect(page.locator('#books button', { hasText: 'Find details' })).toHaveCount(300);
  await findButton(page, 'Book 299').click();
  await expect(heading(page)).toHaveText('Matches for “Book 299” from Open Library');
  await expect(status(page)).toHaveText(LOOKING);
  await expect(panel(page)).toBeInViewport();
});
