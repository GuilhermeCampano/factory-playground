import { test, expect } from './openlibrary.js';

// Adding a book searches Open Library (BOOK-04): answer every search with no matches.
test.beforeEach(({ search }) => search.answer({ fixture: 'search-empty.json' }));

// Named .spec.js so `npm test` (node --test) does not pick these up. Run with `npm run e2e`.

const line = (page) => page.locator('#left');
const toggle = (page) => page.getByRole('checkbox', { name: 'Sort by rating', exact: true });
const star = (page, title, n) => page.getByRole('button', { name: `Rate ${title} ${n} ${n === 1 ? 'star' : 'stars'}`, exact: true });
const row = (page, title) => page.locator('#books li').filter({ has: page.getByLabel(`Read ${title}`, { exact: true }) });
const titles = (page) => page.locator('#books li span').allTextContents();

async function add(page, title) {
  await page.getByLabel('Book title').fill(title);
  await page.getByRole('button', { name: 'Add' }).click();
}

// Seeds `books` (and optionally `sortByRating`) before the page reads them. A value of undefined removes the key.
async function seed(page, books, sortByRating) {
  await page.goto('/');
  await page.evaluate(([b, s]) => {
    localStorage.clear();
    if (b !== undefined) localStorage.setItem('books', JSON.stringify(b));
    if (s !== undefined) localStorage.setItem('sortByRating', s);
  }, [books, sortByRating]);
  await page.reload();
}

const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('books') || '[]'));
const rawBooks = (page) => page.evaluate(() => localStorage.getItem('books'));
const sortKey = (page) => page.evaluate(() => localStorage.getItem('sortByRating'));

const errorsOn = (page) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e));
  return errors;
};

// Seed for H rows: Dune (3), Emma (unrated), Fiasco (5), Gilead (3), in that order.
const H = [
  { id: 'd', title: 'Dune', read: false, rating: 3 },
  { id: 'e', title: 'Emma', read: false },
  { id: 'f', title: 'Fiasco', read: false, rating: 5 },
  { id: 'g', title: 'Gilead', read: false, rating: 3 },
];
const ADDED = ['Dune', 'Emma', 'Fiasco', 'Gilead'];
const SORTED = ['Fiasco', 'Dune', 'Gilead', 'Emma'];

test('H1 Turn on "Sort by rating" → Fiasco, Dune, Gilead, Emma; key is "1"; stored books stay in added order', async ({ page }) => {
  await seed(page, H);
  await toggle(page).check();
  await expect.poll(() => titles(page)).toEqual(SORTED);
  expect(await sortKey(page)).toBe('1');
  expect((await stored(page)).map((b) => b.title)).toEqual(ADDED);
});

test('H2 Toggle on, reload → still checked and still sorted', async ({ page }) => {
  await seed(page, H);
  await toggle(page).check();
  await page.reload();
  await expect(toggle(page)).toBeChecked();
  await expect.poll(() => titles(page)).toEqual(SORTED);
});

test('H3 Toggle on, turn it off → added order, key absent, still added order after a reload', async ({ page }) => {
  await seed(page, H);
  await toggle(page).check();
  await expect.poll(() => titles(page)).toEqual(SORTED);
  await toggle(page).uncheck();
  await expect.poll(() => titles(page)).toEqual(ADDED);
  expect(await sortKey(page)).toBeNull();
  await page.reload();
  await expect(toggle(page)).not.toBeChecked();
  await expect.poll(() => titles(page)).toEqual(ADDED);
});

test('H4 Toggle on, rate Emma 4 → re-sorts; clear Fiasco\'s 5 → Fiasco drops to last', async ({ page }) => {
  await seed(page, H);
  await toggle(page).check();
  await star(page, 'Emma', 4).click();
  await expect.poll(() => titles(page)).toEqual(['Fiasco', 'Emma', 'Dune', 'Gilead']);
  await star(page, 'Fiasco', 5).click();
  await expect.poll(() => titles(page)).toEqual(['Emma', 'Dune', 'Gilead', 'Fiasco']);
  expect((await stored(page)).map((b) => b.title)).toEqual(ADDED);
});

test('H5 First visit → the toggle is unchecked and rows are in added order', async ({ page }) => {
  await seed(page, H);
  await expect(toggle(page)).not.toBeChecked();
  await expect.poll(() => titles(page)).toEqual(ADDED);
  expect(await sortKey(page)).toBeNull();
});

test('F1 Stored sortByRating "true", "0", "", "on" → no error, unchecked, added order', async ({ page }) => {
  const errors = errorsOn(page);
  for (const value of ['true', '0', '', 'on']) {
    await seed(page, H, value);
    await expect(toggle(page)).not.toBeChecked();
    await expect.poll(() => titles(page)).toEqual(ADDED);
  }
  expect(errors).toEqual([]);
});

test('F2 Toggle on with bad ratings 7, "3", 2.5 and a valid 2 → the 2 first, bad ones after in added order, left as stored', async ({ page }) => {
  const errors = errorsOn(page);
  const books = [
    { id: 'a', title: 'Seven', read: false, rating: 7 },
    { id: 'b', title: 'Text', read: false, rating: '3' },
    { id: 'c', title: 'Half', read: false, rating: 2.5 },
    { id: 'd', title: 'Two', read: false, rating: 2 },
  ];
  await seed(page, books);
  await toggle(page).check();
  await expect.poll(() => titles(page)).toEqual(['Two', 'Seven', 'Text', 'Half']);
  expect(await stored(page)).toEqual(books);
  expect(errors).toEqual([]);
});

test('F3 Toggle on, then off → the raw books string is identical before and after each switch', async ({ page }) => {
  await seed(page, H);
  const before = await rawBooks(page);
  await toggle(page).check();
  await expect.poll(() => sortKey(page)).toBe('1');
  expect(await rawBooks(page)).toBe(before);
  await toggle(page).uncheck();
  await expect.poll(() => sortKey(page)).toBeNull();
  expect(await rawBooks(page)).toBe(before);
});

test('F4 No books key but sortByRating "1" → checked, empty list, no errors', async ({ page }) => {
  const errors = errorsOn(page);
  await seed(page, undefined, '1');
  await expect(toggle(page)).toBeChecked();
  await expect(page.locator('#books li')).toHaveCount(0);
  expect(await rawBooks(page)).toBeNull();
  expect(errors).toEqual([]);
});

test('E1 Empty list → the toggle shows and switches on and off, nothing else appears, no errors', async ({ page }) => {
  const errors = errorsOn(page);
  await seed(page, undefined);
  await expect(toggle(page)).toBeVisible();
  await toggle(page).check();
  expect(await sortKey(page)).toBe('1');
  await expect(page.locator('#books li')).toHaveCount(0);
  await expect(line(page)).toHaveText('');
  await toggle(page).uncheck();
  expect(await sortKey(page)).toBeNull();
  await expect(page.locator('#books li')).toHaveCount(0);
  expect(await rawBooks(page)).toBeNull();
  expect(errors).toEqual([]);
});

test('E2 One book, rated or not, toggle on → that one row shows', async ({ page }) => {
  await seed(page, [{ id: 'a', title: 'Dune', read: false }], '1');
  await expect.poll(() => titles(page)).toEqual(['Dune']);
  await seed(page, [{ id: 'a', title: 'Dune', read: false, rating: 4 }], '1');
  await expect.poll(() => titles(page)).toEqual(['Dune']);
});

test('E3 Toggle on, all unrated or all rated the same → added order', async ({ page }) => {
  await seed(page, ADDED.map((title, i) => ({ id: `u${i}`, title, read: false })), '1');
  await expect.poll(() => titles(page)).toEqual(ADDED);
  await seed(page, ADDED.map((title, i) => ({ id: `s${i}`, title, read: false, rating: 3 })), '1');
  await expect.poll(() => titles(page)).toEqual(ADDED);
});

test('E4 Toggle on, add a book → it shows last and is stored at the end of books', async ({ page }) => {
  await seed(page, H, '1');
  await add(page, 'Hamlet');
  await expect.poll(() => titles(page)).toEqual([...SORTED, 'Hamlet']);
  expect((await stored(page)).map((b) => b.title)).toEqual([...ADDED, 'Hamlet']);
});

test('E5 Toggle on, tick Fiasco (first) and remove Gilead (third) → only those change, still sorted, line counts right', async ({ page }) => {
  await seed(page, H, '1');
  await expect(line(page)).toHaveText('4 of 4 left to read');
  await page.getByLabel('Read Fiasco', { exact: true }).check();
  await expect(line(page)).toHaveText('3 of 4 left to read');
  await page.getByLabel('Remove Gilead', { exact: true }).click();
  await expect.poll(() => titles(page)).toEqual(['Fiasco', 'Dune', 'Emma']);
  await expect(line(page)).toHaveText('2 of 3 left to read');
  expect(await stored(page)).toEqual([H[0], H[1], { ...H[2], read: true }]);
});

test('E6 Viewport 320px → the toggle and its label are visible, no sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await seed(page, H);
  await expect(toggle(page)).toBeVisible();
  await expect(page.locator('.controls label')).toBeVisible();
  await expect(page.locator('.controls label')).toHaveText('Sort by rating');
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  expect(fits).toBe(true);
});

test('E7 Two books with the same title and different ratings, toggle on → each row acts on its own book', async ({ page }) => {
  await seed(page, [
    { id: 'a', title: 'Dune', read: false, rating: 2 },
    { id: 'b', title: 'Dune', read: false, rating: 4 },
  ], '1');
  const rows = page.locator('#books li');
  // Drawn first is b (4), then a (2).
  await expect(rows.nth(0).locator('[aria-pressed="true"]')).toHaveAttribute('aria-label', 'Rate Dune 4 stars');
  await rows.nth(0).locator('input[type=checkbox]').check();
  let books = await stored(page);
  expect(books.map((b) => b.read)).toEqual([false, true]);
  // Rate the drawn-second row (a) 5: it moves to the top, b stays 4.
  await rows.nth(1).locator('.star').nth(4).click();
  books = await stored(page);
  expect(books.map((b) => b.rating)).toEqual([5, 4]);
  await expect(rows.nth(0).locator('[aria-pressed="true"]')).toHaveAttribute('aria-label', 'Rate Dune 5 stars');
  await expect(rows.nth(0).locator('input[type=checkbox]')).not.toBeChecked();
  await expect(rows.nth(1).locator('input[type=checkbox]')).toBeChecked();
});

test('I1 Click the toggle three times quickly → ends on, sorted, key "1"', async ({ page }) => {
  await seed(page, H);
  for (let i = 0; i < 3; i++) await toggle(page).click();
  await expect(toggle(page)).toBeChecked();
  await expect.poll(() => titles(page)).toEqual(SORTED);
  expect(await sortKey(page)).toBe('1');
  const shown = await toggle(page).isChecked();
  expect(shown).toBe((await sortKey(page)) === '1');
});

test('I2 Toggle on, Enter on Emma\'s 4th star → Emma moves to second, focus on her 4th star in the new row', async ({ page }) => {
  await seed(page, H, '1');
  await star(page, 'Emma', 4).focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => titles(page)).toEqual(['Fiasco', 'Emma', 'Dune', 'Gilead']);
  await expect(star(page, 'Emma', 4)).toBeFocused();
  await expect(page.locator('#books li').nth(1).locator('.star').nth(3)).toBeFocused();
});

test('A1 Keyboard only: Tab reaches the toggle before the first row; Space switches it and keeps focus', async ({ page }) => {
  await seed(page, H);
  await page.getByLabel('Book title').focus();
  await page.keyboard.press('Tab'); // Add
  await page.keyboard.press('Tab');
  await expect(toggle(page)).toBeFocused();
  await expect(toggle(page)).toHaveAccessibleName('Sort by rating');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Read Dune', { exact: true })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(toggle(page)).toBeFocused();
  await page.keyboard.press('Space');
  await expect(toggle(page)).toBeChecked();
  await expect(toggle(page)).toBeFocused();
  await expect.poll(() => titles(page)).toEqual(SORTED);
  await page.keyboard.press('Space');
  await expect(toggle(page)).not.toBeChecked();
  await expect(toggle(page)).toBeFocused();
});

test('P1 500 books → toggle on sorts within 500 ms; rating the last-drawn book re-sorts within 500 ms', async ({ page }) => {
  const books = Array.from({ length: 500 }, (_, i) => {
    const b = { id: `b${i}`, title: `Book ${i}`, read: false };
    if (i % 6) b.rating = i % 6;
    return b;
  });
  await seed(page, books);
  await expect(page.locator('#books li')).toHaveCount(500);
  const on = await page.evaluate(() => new Promise((resolve) => {
    const box = document.getElementById('sort');
    const start = performance.now();
    box.click();
    requestAnimationFrame(() => {
      const first = document.querySelector('#books li span').textContent;
      resolve(first === 'Book 5' ? performance.now() - start : Infinity);
    });
  }));
  expect(on).toBeLessThan(500);
  // The last-drawn book is the last-added unrated one (Book 498). Rated 5, it joins the 83 fives near the top.
  const lastTitle = await page.locator('#books li span').last().textContent();
  const resort = await page.evaluate((title) => new Promise((resolve) => {
    const btn = document.querySelector(`button[aria-label="Rate ${title} 5 stars"]`);
    const start = performance.now();
    btn.click();
    requestAnimationFrame(() => {
      const top = [...document.querySelectorAll('#books li span')].slice(0, 100).map((s) => s.textContent);
      resolve(top.includes(title) ? performance.now() - start : Infinity);
    });
  }), lastTitle);
  expect(resort).toBeLessThan(500);
});
