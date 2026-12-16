import { test, expect, DUNE } from './openlibrary.js';

// Book matches on Add (#33, BOOK-04). Every search.json request is answered by the `search` fixture from
// e2e/fixtures/ (or held until the test releases it); the guard in ./openlibrary.js fails a test on any
// Open Library request nothing answered.

const DUNE_FIXTURE = { fixture: 'search-dune.json' };
const EMPTY = { fixture: 'search-empty.json' };
const DUNE_NAMES = [
  'Dune, Frank Herbert · 1965',
  'Dune Messiah, Frank Herbert · 1969',
  'The Road to Dune',
  'Dune: The Graphic Novel, Frank Herbert, Brian Herbert and 2 more · 2020',
  'Children of Dune, Frank Herbert · 1976',
];
const searchUrl = (title) =>
  `https://openlibrary.org/search.json?title=${encodeURIComponent(title)}&fields=key,title,author_name,first_publish_year,cover_i&limit=5`;

const addField = (page) => page.getByLabel('Book title');
const panel = (page) => page.locator('#matches');
const heading = (page) => page.locator('#matches-heading');
const status = (page) => page.locator('#matches-status');
const matchButtons = (page) => panel(page).locator('button.match');
const skipButton = (page) => page.getByRole('button', { name: 'Skip details', exact: true });
const tryAgain = (page) => page.getByRole('button', { name: 'Try again', exact: true });
const row = (page, title) => page.locator('#books li').filter({ has: page.getByLabel(`Read ${title}`, { exact: true }) });
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('books') || '[]'));
const rawBooks = (page) => page.evaluate(() => localStorage.getItem('books'));
const names = (page) => matchButtons(page).evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label')));
const LOOKING = 'Looking up…';
const FAILED = "Couldn't reach Open Library.";
const TIMEOUT = 'Open Library took too long to answer.';

// Opens the page with `books` stored (a fresh list by default).
async function start(page, books = [], extra = {}) {
  await page.goto('/');
  await page.evaluate(({ b, x }) => {
    localStorage.clear();
    localStorage.setItem('books', JSON.stringify(b));
    for (const [k, v] of Object.entries(x)) localStorage.setItem(k, v);
  }, { b: books, x: extra });
  await page.reload();
}

async function add(page, title) {
  await addField(page).fill(title);
  await addField(page).press('Enter');
}

const heldCount = (search, n) => expect.poll(() => search.held.length).toBe(n);
const errorsOn = (page) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e));
  return errors;
};

test('H1 slow search: Dune is listed and stored before the answer; the panel shows the heading, Looking up… and Skip details', async ({ page, search }) => {
  search.answer('hold');
  await start(page);
  await add(page, 'Dune');
  await heldCount(search, 1);
  await expect(row(page, 'Dune')).toBeVisible();
  expect((await stored(page)).map((b) => b.title)).toEqual(['Dune']);
  await expect(heading(page)).toHaveText('Matches for “Dune” from Open Library');
  await expect(status(page)).toHaveText(LOOKING);
  await expect(skipButton(page)).toBeVisible();
  await expect(tryAgain(page)).toBeHidden();
  await expect(matchButtons(page)).toHaveCount(0);
});

test('H2 the Dune answer draws exactly five matches in the fixture\'s order, at a limit', async ({ page, search }) => {
  search.answer(DUNE_FIXTURE);
  await start(page);
  await add(page, 'Dune');
  await expect(matchButtons(page)).toHaveCount(5);
  expect(await names(page)).toEqual(DUNE_NAMES);
  await expect(matchButtons(page).first()).toHaveAccessibleName('Dune, Frank Herbert · 1965');
  await expect(status(page)).toHaveText('Not here? Skip details.');
});

test('H3 picking the first match closes the panel, stores its details, shows them on the row and focuses Add', async ({ page, search }) => {
  search.answer(DUNE_FIXTURE);
  await start(page);
  await add(page, 'Dune');
  await matchButtons(page).first().click();
  await expect(panel(page)).toBeHidden();
  const [book] = await stored(page);
  expect(book.details).toEqual({ key: '/works/OL893414W', authors: ['Frank Herbert'], year: 1965, coverId: 11481354 });
  expect(book.details).toEqual(DUNE);
  await expect(row(page, 'Dune').locator('img.cover')).toHaveAttribute('src', 'https://covers.openlibrary.org/b/id/11481354-M.jpg?default=false');
  await expect(row(page, 'Dune').locator('.details-line')).toHaveText('Frank Herbert · 1965');
  await expect(addField(page)).toBeFocused();
});

test('H4 Skip details while loading aborts the search; Escape on a match closes the panel; the book keeps just its title', async ({ page, search }) => {
  search.answer('hold');
  await start(page);
  await add(page, 'Dune');
  await heldCount(search, 1);
  await skipButton(page).click();
  await expect(panel(page)).toBeHidden();
  await expect(addField(page)).toBeFocused();
  await expect.poll(() => search.aborted).toContain(searchUrl('Dune'));
  expect(await stored(page)).toEqual([{ id: expect.any(String), title: 'Dune', read: false }]);

  search.answer(DUNE_FIXTURE);
  await add(page, 'Emma');
  await expect(matchButtons(page)).toHaveCount(5);
  await matchButtons(page).nth(1).focus();
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
  await expect(addField(page)).toBeFocused();
  expect((await stored(page)).every((b) => !('details' in b))).toBe(true);
});

test('H5 no docs for "Dnue": the spelling hint and Skip details, no Try again', async ({ page, search }) => {
  search.answer(EMPTY);
  await start(page);
  await add(page, 'Dnue');
  await expect(status(page)).toHaveText('No match for “Dnue”. Check the spelling: remove the book and add it again.');
  await expect(skipButton(page)).toBeVisible();
  await expect(tryAgain(page)).toBeHidden();
  await expect(matchButtons(page)).toHaveCount(0);
});

test('H6 a 500 shows the failed state; Try again sends one new search, shows Looking up…, then the matches', async ({ page, search }) => {
  search.answer({ status: 500, body: 'oops' });
  await start(page);
  await add(page, 'Dune');
  await expect(status(page)).toHaveText(FAILED);
  await expect(tryAgain(page)).toBeVisible();
  await expect(skipButton(page)).toBeVisible();
  search.answer('hold');
  await tryAgain(page).click();
  await heldCount(search, 1);
  expect(search.requests).toEqual([searchUrl('Dune'), searchUrl('Dune')]);
  await expect(status(page)).toHaveText(LOOKING);
  await search.held[0].release(DUNE_FIXTURE);
  await expect(matchButtons(page)).toHaveCount(5);
});

test('H7 a search never answered times out at 8 s: the timed-out state with Try again and Skip details', async ({ page, search }) => {
  search.answer('hold');
  await page.clock.install();
  await start(page);
  await add(page, 'Dune');
  await heldCount(search, 1);
  await expect(status(page)).toHaveText(LOOKING);
  await page.clock.runFor(8000);
  await expect(status(page)).toHaveText(TIMEOUT);
  await expect(tryAgain(page)).toBeVisible();
  await expect(skipButton(page)).toBeVisible();
});

test('F1 a 429, a non-JSON body, docs that are not a list and a network error each show the failed state; the books stay', async ({ page, search }) => {
  const answers = [{ status: 429, body: 'slow down' }, { status: 200, body: 'not json' }, { json: { docs: 'x' } }, { abort: true }];
  await start(page);
  for (const [i, answer] of answers.entries()) {
    search.answer(answer);
    await add(page, `Book ${i + 1}`);
    await expect(heading(page)).toHaveText(`Matches for “Book ${i + 1}” from Open Library`);
    await expect(status(page)).toHaveText(FAILED);
    await expect(row(page, `Book ${i + 1}`)).toBeVisible();
  }
  expect((await stored(page)).map((b) => b.title)).toEqual(['Book 1', 'Book 2', 'Book 3', 'Book 4']);
});

test('F2 markup in a match\'s title and author is shown as literal text and never becomes an element', async ({ page, search }) => {
  const title = '<img src=x onerror=window.__x=1>';
  search.answer({ json: { docs: [{ key: '/works/OL1W', title, author_name: ['<b>Frank</b>'], first_publish_year: 1965 }] } });
  await start(page);
  await add(page, 'Dune');
  await expect(matchButtons(page)).toHaveCount(1);
  await expect(matchButtons(page)).toHaveAccessibleName(`${title}, <b>Frank</b> · 1965`);
  await expect(matchButtons(page)).toContainText(title);
  await expect(matchButtons(page)).toContainText('<b>Frank</b> · 1965');
  await expect(panel(page).locator('img')).toHaveCount(0);
  await expect(panel(page).locator('b')).toHaveCount(0);
  expect(await page.evaluate(() => window.__x)).toBeUndefined();
});

test('F3 every search answered 500, three books added → all three listed and stored, the panel failed for the third', async ({ page, search }) => {
  search.answer({ status: 500, body: 'oops' });
  await start(page);
  for (const t of ['Dune', 'Emma', 'Gilead']) await add(page, t);
  await expect(page.locator('#books li')).toHaveCount(3);
  expect((await stored(page)).map((b) => b.title)).toEqual(['Dune', 'Emma', 'Gilead']);
  await expect(heading(page)).toHaveText('Matches for “Gilead” from Open Library');
  await expect(status(page)).toHaveText(FAILED);
});

test('F5 the search URL holds only the title, the fields and the limit', async ({ page, search }) => {
  search.answer(EMPTY);
  await start(page, [{ id: 'emma', title: 'Emma', read: true, rating: 5 }]);
  await add(page, 'Dune & Co?');
  await expect(status(page)).toContainText('No match');
  expect(search.requests).toEqual([
    'https://openlibrary.org/search.json?title=Dune%20%26%20Co%3F&fields=key,title,author_name,first_publish_year,cover_i&limit=5',
  ]);
});

test('E1 loading with stored books and typing without submitting sends nothing to openlibrary.org', async ({ page, search }) => {
  const sent = [];
  page.on('request', (r) => { if (new URL(r.url()).hostname === 'openlibrary.org') sent.push(r.url()); });
  await start(page, [{ id: 'dune', title: 'Dune', read: false }, { id: 'emma', title: 'Emma', read: true }]);
  await addField(page).pressSequentially('Gilead');
  await page.waitForTimeout(500);
  expect(sent).toEqual([]);
  expect(search.requests).toEqual([]);
  await expect(panel(page)).toBeHidden();
});

test('E2 submitting Add empty or with spaces adds nothing, opens no panel and sends nothing', async ({ page, search }) => {
  await start(page);
  await add(page, '');
  await add(page, '    ');
  await page.waitForTimeout(300);
  await expect(page.locator('#books li')).toHaveCount(0);
  expect(await stored(page)).toEqual([]);
  await expect(panel(page)).toBeHidden();
  expect(search.requests).toEqual([]);
});

test('E3 a match without authors or year is named by its title alone; a missing or unknown cover shows the 32×48 placeholder', async ({ page, search }) => {
  search.answer(DUNE_FIXTURE);
  await start(page);
  await add(page, 'Dune');
  const road = matchButtons(page).nth(2);
  await expect(road).toHaveAccessibleName('The Road to Dune');
  await expect(road.locator('.details-line')).toHaveCount(0);
  const messiah = matchButtons(page).nth(1);
  for (const m of [messiah, road]) {
    await expect(m.locator('img')).toHaveCount(0);
    const box = await m.locator('.cover').boundingBox();
    expect([box.width, box.height]).toEqual([32, 48]);
  }
  const first = matchButtons(page).first().locator('img.cover');
  await expect.poll(() => first.evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
  const box = await first.boundingBox();
  expect([box.width, box.height]).toEqual([32, 48]);
});

test('E4 two matches draw two buttons and an empty status line', async ({ page, search }) => {
  search.answer({ json: { docs: [
    { key: '/works/OL1W', title: 'One', author_name: ['A'], first_publish_year: 2001 },
    { key: '/works/OL2W', title: 'Two' },
  ] } });
  await start(page);
  await add(page, 'Dune');
  await expect(matchButtons(page)).toHaveCount(2);
  await expect(status(page)).toHaveText('');
});

test('E5 at 390 px each match fills the panel\'s width; at 320 px a 200-character title scrolls nothing sideways', async ({ page, search }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  search.answer(DUNE_FIXTURE);
  await start(page);
  await add(page, 'Dune');
  await expect(matchButtons(page)).toHaveCount(5);
  const widths = await panel(page).evaluate((p) => {
    const s = getComputedStyle(p);
    const content = p.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    return { content, buttons: [...p.querySelectorAll('button.match')].map((b) => b.getBoundingClientRect().width) };
  });
  for (const w of widths.buttons) expect(w).toBeCloseTo(widths.content, 0);

  await page.setViewportSize({ width: 320, height: 640 });
  const long = 'A'.repeat(200);
  search.answer({ json: { docs: [{ key: '/works/OL1W', title: long, author_name: ['B'.repeat(200)], first_publish_year: 1999 }] } });
  await add(page, long);
  await expect(matchButtons(page)).toHaveCount(1);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('E6 two books titled Dune, panel open for the second: the pick lands on the second only', async ({ page, search }) => {
  search.answer(DUNE_FIXTURE);
  await start(page, [{ id: 'first', title: 'Dune', read: false }]);
  await add(page, 'Dune');
  await matchButtons(page).first().click();
  await expect(panel(page)).toBeHidden();
  const [one, two] = await stored(page);
  expect(one).toEqual({ id: 'first', title: 'Dune', read: false });
  expect(two.details).toEqual(DUNE);
});

test('E7 with Sort by rating on, the pick lands on the added book and the panel stays under the Add form', async ({ page, search }) => {
  search.answer(DUNE_FIXTURE);
  const books = [{ id: 'gilead', title: 'Gilead', read: false }, { id: 'emma', title: 'Emma', read: false, rating: 5 }];
  await start(page, books, { sortByRating: '1' });
  await add(page, 'Dune');
  await expect(matchButtons(page)).toHaveCount(5);
  const form = await page.locator('#add').boundingBox();
  const box = await panel(page).boundingBox();
  const list = await page.locator('#books').boundingBox();
  expect(box.y).toBeGreaterThanOrEqual(form.y + form.height);
  expect(box.y + box.height).toBeLessThanOrEqual(list.y);
  await matchButtons(page).first().click();
  const after = await stored(page);
  expect(after.slice(0, 2)).toEqual(books);
  expect(after[2]).toMatchObject({ title: 'Dune', details: DUNE });
  await expect(row(page, 'Dune').locator('.details-line')).toHaveText('Frank Herbert · 1965');
});

test('I1 adding Gilead while Dune is held aborts Dune\'s search; Dune\'s late answer changes nothing', async ({ page, search }) => {
  search.answer('hold');
  await start(page);
  await add(page, 'Dune');
  await heldCount(search, 1);
  await add(page, 'Gilead');
  await heldCount(search, 2);
  await expect.poll(() => search.aborted).toContain(searchUrl('Dune'));
  await expect(heading(page)).toHaveText('Matches for “Gilead” from Open Library');
  await search.held[0].release(DUNE_FIXTURE);
  await page.waitForTimeout(300);
  await expect(heading(page)).toHaveText('Matches for “Gilead” from Open Library');
  await expect(status(page)).toHaveText(LOOKING);
  await expect(matchButtons(page)).toHaveCount(0);
  expect((await stored(page)).every((b) => !('details' in b))).toBe(true);
});

test('I2 after Skip, Escape or a pick, a held answer released changes neither the page nor storage', async ({ page, search }) => {
  search.answer('hold');
  await start(page);

  await add(page, 'Dune');
  await heldCount(search, 1);
  await skipButton(page).click();

  await add(page, 'Emma');
  await heldCount(search, 2);
  await skipButton(page).focus();
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();

  await add(page, 'Gilead');
  await heldCount(search, 3);
  search.answer(DUNE_FIXTURE);
  await add(page, 'Kindred');
  await expect(matchButtons(page)).toHaveCount(5);
  await matchButtons(page).first().click();
  await expect(panel(page)).toBeHidden();

  const before = await rawBooks(page);
  const html = await page.locator('main').innerHTML();
  for (const held of search.held) await held.release(DUNE_FIXTURE);
  await page.waitForTimeout(300);
  expect(await rawBooks(page)).toBe(before);
  expect(await page.locator('main').innerHTML()).toBe(html);
  await expect(panel(page)).toBeHidden();
});

test('I3 a search timed out at 8 s stays timed out when its answer arrives late', async ({ page, search }) => {
  search.answer('hold');
  await page.clock.install();
  await start(page);
  await add(page, 'Dune');
  await heldCount(search, 1);
  await page.clock.runFor(8000);
  await expect(status(page)).toHaveText(TIMEOUT);
  await search.held[0].release(DUNE_FIXTURE);
  await page.clock.runFor(300);
  await expect(status(page)).toHaveText(TIMEOUT);
  await expect(matchButtons(page)).toHaveCount(0);
  expect((await stored(page))[0].details).toBeUndefined();
});

test('I4 removing the panel\'s book closes it and aborts the search; removing, rating or ticking another leaves it', async ({ page, search }) => {
  search.answer('hold');
  await start(page, [{ id: 'emma', title: 'Emma', read: false }, { id: 'gilead', title: 'Gilead', read: false }]);
  await add(page, 'Dune');
  await heldCount(search, 1);
  await page.getByRole('button', { name: 'Remove Dune', exact: true }).click();
  await expect(panel(page)).toBeHidden();
  await expect.poll(() => search.aborted).toContain(searchUrl('Dune'));

  await add(page, 'Kindred');
  await heldCount(search, 2);
  await page.getByRole('button', { name: 'Remove Emma', exact: true }).click();
  await page.getByRole('button', { name: 'Rate Gilead 3 stars', exact: true }).click();
  await page.getByLabel('Read Gilead', { exact: true }).check();
  await expect(panel(page)).toBeVisible();
  await expect(heading(page)).toHaveText('Matches for “Kindred” from Open Library');
  await expect(status(page)).toHaveText(LOOKING);
  expect(search.aborted).not.toContain(searchUrl('Kindred'));
});

test('I5 a reload while loading closes the panel; the book stays without details and no search starts on load', async ({ page, search }) => {
  search.answer('hold');
  await start(page);
  await add(page, 'Dune');
  await heldCount(search, 1);
  await page.reload();
  await expect(row(page, 'Dune')).toBeVisible();
  await expect(panel(page)).toBeHidden();
  await page.waitForTimeout(300);
  expect(search.requests).toHaveLength(1);
  expect((await stored(page))[0].details).toBeUndefined();
});

test('I6 Try again pressed twice fast sends one request; a match double-clicked stores its details once, with no error', async ({ page, search }) => {
  const errors = errorsOn(page);
  search.answer({ status: 500, body: 'oops' });
  await start(page);
  await add(page, 'Dune');
  await expect(status(page)).toHaveText(FAILED);
  search.answer('hold');
  await tryAgain(page).dblclick();
  await heldCount(search, 1);
  await page.waitForTimeout(300);
  expect(search.requests).toHaveLength(2);
  await expect(panel(page)).toBeVisible();
  await expect(tryAgain(page)).toBeHidden();
  await search.held[0].release(DUNE_FIXTURE);

  await expect(matchButtons(page)).toHaveCount(5);
  await matchButtons(page).first().dblclick();
  await expect(panel(page)).toBeHidden();
  expect(await stored(page)).toEqual([{ id: expect.any(String), title: 'Dune', read: false, details: DUNE }]);
  await expect(page.getByLabel('Sort by rating')).not.toBeChecked();
  await expect(addField(page)).toBeFocused();
  expect(errors).toEqual([]);
});

test('A1 the panel is a region named by its heading, its status line is polite, its covers are decorative', async ({ page, search }) => {
  search.answer(DUNE_FIXTURE);
  await start(page);
  await add(page, 'Dune');
  await expect(matchButtons(page)).toHaveCount(5);
  await expect(page.getByRole('region', { name: 'Matches for “Dune” from Open Library', exact: true })).toBeVisible();
  await expect(status(page)).toHaveAttribute('aria-live', 'polite');
  // One retried check, not a loop over a snapshot: a cover answered 404 (the fixture's 999999) swaps its
  // <img> for the placeholder at any moment, so an <img> listed before the swap may be gone when checked.
  const imgs = panel(page).locator('img');
  await expect(imgs).not.toHaveCount(0);
  await expect(panel(page).locator('img:not([alt=""])')).toHaveCount(0);
});

test('A2 keyboard only: Tab goes Add, the five matches, Skip details (Try again first when failed); Enter picks', async ({ page, search }) => {
  search.answer(DUNE_FIXTURE);
  await start(page);
  await addField(page).focus();
  await page.keyboard.type('Dune');
  await page.keyboard.press('Enter');
  await expect(matchButtons(page)).toHaveCount(5);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeFocused();
  for (const name of DUNE_NAMES) {
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name, exact: true })).toBeFocused();
  }
  await page.keyboard.press('Tab');
  await expect(skipButton(page)).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await expect(panel(page)).toBeHidden();
  expect((await stored(page))[0].details.key).toBe('/works/OL893417W');
  await expect(addField(page)).toBeFocused();

  search.answer({ status: 500, body: 'oops' });
  await page.keyboard.type('Emma');
  await page.keyboard.press('Enter');
  await expect(status(page)).toHaveText(FAILED);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(tryAgain(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(skipButton(page)).toBeFocused();
  // Enter on Try again hides it while loading; focus moves on to Skip details.
  search.answer('hold');
  await page.keyboard.press('Shift+Tab');
  await expect(tryAgain(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await heldCount(search, 1);
  await expect(tryAgain(page)).toBeHidden();
  await expect(skipButton(page)).toBeFocused();
});

test('A3 match buttons, Try again and Skip details are at least 24×24 px and show the 2 px focus outline', async ({ page, search }) => {
  const check = async (locator) => {
    const box = await locator.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(24);
    expect(box.height).toBeGreaterThanOrEqual(24);
    await expect(locator).toBeFocused();
    const outline = await locator.evaluate((el) => { const s = getComputedStyle(el); return [s.outlineStyle, s.outlineWidth]; });
    expect(outline).toEqual(['solid', '2px']);
  };
  search.answer(DUNE_FIXTURE);
  await start(page);
  await add(page, 'Dune');
  await expect(matchButtons(page)).toHaveCount(5);
  await page.keyboard.press('Tab');
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab');
    await check(matchButtons(page).nth(i));
  }
  await page.keyboard.press('Tab');
  await check(skipButton(page));

  search.answer({ status: 500, body: 'oops' });
  await addField(page).focus();
  await page.keyboard.type('Emma');
  await page.keyboard.press('Enter');
  await expect(status(page)).toHaveText(FAILED);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await check(tryAgain(page));
});

test('P1 five matches draw within 200 ms of the answer arriving, and the Add field stays usable while a search is out', async ({ page, search }) => {
  search.answer('hold');
  await start(page);
  await add(page, 'Dune');
  await heldCount(search, 1);
  await addField(page).fill('Gilead');
  await expect(addField(page)).toHaveValue('Gilead');
  await page.evaluate(() => {
    const list = document.getElementById('matches-list');
    new MutationObserver(() => {
      if (list.children.length === 5 && window.__drawnAt === undefined) window.__drawnAt = performance.now();
    }).observe(list, { childList: true });
  });
  await search.held[0].release(DUNE_FIXTURE);
  await expect(matchButtons(page)).toHaveCount(5);
  const ms = await page.evaluate(() => {
    const entry = performance.getEntriesByType('resource').find((e) => e.name.includes('search.json'));
    return window.__drawnAt - entry.responseEnd;
  });
  expect(ms).toBeLessThan(200);
});
