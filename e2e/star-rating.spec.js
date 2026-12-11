import { test, expect } from './openlibrary.js';

// Adding a book searches Open Library (BOOK-04): answer every search with no matches.
test.beforeEach(({ search }) => search.answer({ fixture: 'search-empty.json' }));

// Named .spec.js so `npm test` (node --test) does not pick these up. Run with `npm run e2e`.

const line = (page) => page.locator('#left');
const star = (page, title, n) => page.getByRole('button', { name: `Rate ${title} ${n} ${n === 1 ? 'star' : 'stars'}`, exact: true });
const row = (page, title) => page.locator('#books li').filter({ has: page.getByLabel(`Read ${title}`, { exact: true }) });

async function add(page, title) {
  await page.getByLabel('Book title').fill(title);
  await page.getByRole('button', { name: 'Add' }).click();
}

async function seed(page, books) {
  await page.goto('/');
  await page.evaluate((b) => localStorage.setItem('books', JSON.stringify(b)), books);
  await page.reload();
}

const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('books') || '[]'));

// The five star glyphs of a row, in order, e.g. '★★★★☆'.
const glyphs = (page, title) => row(page, title).locator('.star').allTextContents().then((t) => t.join(''));

async function expectStars(page, title, filled) {
  await expect.poll(() => glyphs(page, title)).toBe('★'.repeat(filled) + '☆'.repeat(5 - filled));
  for (let n = 1; n <= 5; n++) {
    await expect(star(page, title, n)).toHaveAttribute('aria-pressed', String(n === filled));
  }
}

test('H1 Click Dune\'s 4th star → 4 filled, stored rating 4, still 4 after a reload', async ({ page }) => {
  await seed(page, [{ id: 'a', title: 'Dune', read: false }]);
  await star(page, 'Dune', 4).click();
  await expectStars(page, 'Dune', 4);
  expect((await stored(page))[0]).toEqual({ id: 'a', title: 'Dune', read: false, rating: 4 });
  await page.reload();
  await expectStars(page, 'Dune', 4);
});

test('H2 Dune rated 4, click its 4th star → all empty, no rating key, still unrated after a reload', async ({ page }) => {
  await seed(page, [{ id: 'a', title: 'Dune', read: false, rating: 4 }]);
  await expectStars(page, 'Dune', 4);
  await star(page, 'Dune', 4).click();
  await expectStars(page, 'Dune', 0);
  const [dune] = await stored(page);
  expect('rating' in dune).toBe(false);
  await page.reload();
  await expectStars(page, 'Dune', 0);
});

test('H3 Dune rated 4, click its 2nd star → 2 filled, stored rating 2', async ({ page }) => {
  await seed(page, [{ id: 'a', title: 'Dune', read: false, rating: 4 }]);
  await star(page, 'Dune', 2).click();
  await expectStars(page, 'Dune', 2);
  expect((await stored(page))[0].rating).toBe(2);
});

test('H4 Star names read "Rate Dune 1 star" to "Rate Dune 5 stars"; only the current rating is pressed', async ({ page }) => {
  await seed(page, [
    { id: 'a', title: 'Dune', read: false, rating: 3 },
    { id: 'b', title: 'Emma', read: false },
  ]);
  const names = await row(page, 'Dune').locator('.star').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  expect(names).toEqual(['Rate Dune 1 star', 'Rate Dune 2 stars', 'Rate Dune 3 stars', 'Rate Dune 4 stars', 'Rate Dune 5 stars']);
  await expect(star(page, 'Dune', 1)).toHaveAttribute('aria-pressed', 'false');
  await expect(star(page, 'Dune', 3)).toHaveAttribute('aria-pressed', 'true');
  await expect(row(page, 'Dune').locator('[aria-pressed="true"]')).toHaveCount(1);
  await expect(row(page, 'Emma').locator('[aria-pressed="false"]')).toHaveCount(5);
  await expect(row(page, 'Emma').locator('[aria-pressed="true"]')).toHaveCount(0);
});

test('F1 Stored books with no or bad ratings → no page error, each shows 5 empty stars and none pressed', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e));
  await seed(page, [
    { id: 'a', title: 'None', read: false },
    { id: 'b', title: 'Seven', read: false, rating: 7 },
    { id: 'c', title: 'Text', read: false, rating: '3' },
    { id: 'd', title: 'Half', read: false, rating: 2.5 },
    { id: 'e', title: 'Null', read: false, rating: null },
  ]);
  await expect(page.locator('#books li')).toHaveCount(5);
  for (const t of ['None', 'Seven', 'Text', 'Half', 'Null']) await expectStars(page, t, 0);
  expect(errors).toEqual([]);
});

test('F2 A stored rating "3", click its 3rd star → stores the number 3 and shows 3 filled', async ({ page }) => {
  await seed(page, [{ id: 'a', title: 'Dune', read: false, rating: '3' }]);
  await star(page, 'Dune', 3).click();
  await expectStars(page, 'Dune', 3);
  expect((await stored(page))[0].rating).toBe(3);
});

test('F3 A title with HTML and quotes → literal text, literal star names, nothing injected', async ({ page }) => {
  const title = '<b>"Hi"</b> & co';
  await seed(page, [{ id: 'a', title, read: false }]);
  await expect(page.locator('#books li span')).toHaveText(title);
  await expect(page.locator('#books b')).toHaveCount(0);
  await expect(star(page, title, 2)).toHaveAttribute('aria-label', 'Rate <b>"Hi"</b> & co 2 stars');
  await star(page, title, 2).click();
  await expectStars(page, title, 2);
  await expect(page.locator('#books b')).toHaveCount(0);
});

test('F4 Rate one of two books → the other is unchanged in storage, and the line is unchanged', async ({ page }) => {
  const emma = { id: 'b', title: 'Emma', read: true, rating: 5 };
  await seed(page, [{ id: 'a', title: 'Dune', read: false }, emma]);
  await expect(line(page)).toHaveText('1 of 2 left to read');
  await star(page, 'Dune', 3).click();
  await expectStars(page, 'Dune', 3);
  const books = await stored(page);
  expect(books[1]).toEqual(emma);
  await expect(line(page)).toHaveText('1 of 2 left to read');
});

test('E1 No books → no star buttons and no errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e));
  await page.goto('/');
  await page.evaluate(() => localStorage.removeItem('books'));
  await page.reload();
  await expect(page.locator('#books li')).toHaveCount(0);
  await expect(page.locator('.star')).toHaveCount(0);
  await expect(line(page)).toHaveText('');
  expect(errors).toEqual([]);
});

test('E2 A read book → can be rated, stays read, and the stars are not struck through', async ({ page }) => {
  await seed(page, [{ id: 'a', title: 'Dune', read: true }]);
  await star(page, 'Dune', 5).click();
  await expectStars(page, 'Dune', 5);
  await expect(page.getByLabel('Read Dune')).toBeChecked();
  expect((await stored(page))[0]).toEqual({ id: 'a', title: 'Dune', read: true, rating: 5 });
  const decorations = await row(page, 'Dune').locator('.stars, .star').evaluateAll((els) =>
    els.map((e) => getComputedStyle(e).textDecorationLine));
  for (const d of decorations) expect(d).not.toContain('line-through');
});

test('E3 A 200-character title at 320px → wraps inside the row, no sideways scroll, stars below it', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const title = 'x'.repeat(200);
  await seed(page, [{ id: 'a', title, read: false }]);
  const titleBox = await page.locator('#books li span').boundingBox();
  const starsBox = await page.locator('#books .stars').boundingBox();
  const rowBox = await page.locator('#books li').boundingBox();
  expect(titleBox.x + titleBox.width).toBeLessThanOrEqual(rowBox.x + rowBox.width);
  expect(starsBox.y).toBeGreaterThanOrEqual(titleBox.y + titleBox.height);
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  expect(fits).toBe(true);
});

test('E4 Two books with the same title → each row\'s stars rate only their own book', async ({ page }) => {
  await seed(page, [
    { id: 'a', title: 'Dune', read: false },
    { id: 'b', title: 'Dune', read: false },
  ]);
  const rows = page.locator('#books li');
  await rows.nth(1).locator('.star').nth(3).click();
  let books = await stored(page);
  expect(books[0].rating).toBeUndefined();
  expect(books[1].rating).toBe(4);
  await rows.nth(0).locator('.star').nth(1).click();
  books = await stored(page);
  expect(books[0].rating).toBe(2);
  expect(books[1].rating).toBe(4);
  await expect(rows.nth(0).locator('[aria-pressed="true"]')).toHaveAttribute('aria-label', 'Rate Dune 2 stars');
  await expect(rows.nth(1).locator('[aria-pressed="true"]')).toHaveAttribute('aria-label', 'Rate Dune 4 stars');
});

test('E5 Add a new book after rating others → it is unrated, the others keep their ratings', async ({ page }) => {
  await seed(page, [{ id: 'a', title: 'Dune', read: false }]);
  await star(page, 'Dune', 4).click();
  await add(page, 'Emma');
  await expectStars(page, 'Emma', 0);
  await expectStars(page, 'Dune', 4);
  const books = await stored(page);
  expect(books[0].rating).toBe(4);
  expect('rating' in books[1]).toBe(false);
});

test('E6 Remove a rated book → the others keep their ratings', async ({ page }) => {
  await seed(page, [
    { id: 'a', title: 'Dune', read: false, rating: 2 },
    { id: 'b', title: 'Emma', read: false, rating: 5 },
    { id: 'c', title: 'Ulysses', read: false, rating: 1 },
  ]);
  await page.getByLabel('Remove Emma').click();
  await expectStars(page, 'Dune', 2);
  await expectStars(page, 'Ulysses', 1);
  expect((await stored(page)).map((b) => b.rating)).toEqual([2, 1]);
});

test('I1 Same star twice quickly → unrated; three times → rated; storage always matches', async ({ page }) => {
  await seed(page, [{ id: 'a', title: 'Dune', read: false }]);
  await star(page, 'Dune', 3).click();
  await star(page, 'Dune', 3).click();
  await expectStars(page, 'Dune', 0);
  expect('rating' in (await stored(page))[0]).toBe(false);
  for (let i = 0; i < 3; i++) await star(page, 'Dune', 3).click();
  await expectStars(page, 'Dune', 3);
  expect((await stored(page))[0].rating).toBe(3);
});

test('I2 Rate, reload, then click the same star → it clears', async ({ page }) => {
  await seed(page, [{ id: 'a', title: 'Dune', read: false }]);
  await star(page, 'Dune', 5).click();
  await expectStars(page, 'Dune', 5);
  await page.reload();
  await star(page, 'Dune', 5).click();
  await expectStars(page, 'Dune', 0);
  expect('rating' in (await stored(page))[0]).toBe(false);
});

test('A1 Keyboard only: Tab reaches stars 1–5 between the checkbox and Remove; Enter and Space rate and keep focus', async ({ page }) => {
  await seed(page, [{ id: 'a', title: 'Dune', read: false }]);
  // BOOK-05: a row without details has Find details between the checkbox and the stars.
  await page.getByRole('button', { name: 'Find details for Dune', exact: true }).focus();
  for (let n = 1; n <= 5; n++) {
    await page.keyboard.press('Tab');
    await expect(star(page, 'Dune', n)).toBeFocused();
  }
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Remove Dune')).toBeFocused();

  await star(page, 'Dune', 4).focus();
  await page.keyboard.press('Enter');
  await expectStars(page, 'Dune', 4);
  await expect(star(page, 'Dune', 4)).toBeFocused();

  await page.keyboard.press('Shift+Tab');
  await expect(star(page, 'Dune', 3)).toBeFocused();
  await page.keyboard.press('Space');
  await expectStars(page, 'Dune', 3);
  await expect(star(page, 'Dune', 3)).toBeFocused();
  expect((await stored(page))[0].rating).toBe(3);
});

test('A2 Each star is at least 24×24 CSS px', async ({ page }) => {
  await seed(page, [{ id: 'a', title: 'Dune', read: false }]);
  for (let n = 1; n <= 5; n++) {
    const box = await star(page, 'Dune', n).boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(24);
    expect(box.height).toBeGreaterThanOrEqual(24);
  }
});

test('P1 500 stored books → 2,500 star buttons; rating the last book shows within 500 ms', async ({ page }) => {
  const books = Array.from({ length: 500 }, (_, i) => ({ id: `b${i}`, title: `Book ${i}`, read: false }));
  await seed(page, books);
  await expect(page.locator('.star')).toHaveCount(2500);
  const last = star(page, 'Book 499', 4);
  await last.scrollIntoViewIfNeeded();
  const ms = await page.evaluate(() => new Promise((resolve) => {
    const btn = document.querySelector('button[aria-label="Rate Book 499 4 stars"]');
    const start = performance.now();
    btn.click();
    requestAnimationFrame(() => {
      const now = document.querySelector('button[aria-label="Rate Book 499 4 stars"]');
      resolve(now.getAttribute('aria-pressed') === 'true' ? performance.now() - start : Infinity);
    });
  }));
  expect(ms).toBeLessThan(500);
  await expectStars(page, 'Book 499', 4);
});
