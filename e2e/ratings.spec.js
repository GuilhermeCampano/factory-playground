import { test, expect } from '@playwright/test';

// Star ratings and sort by rating (#4). Row ids are from docs/specs/issue-4-star-ratings-and-sort-by-rating.md.
// Named .spec.js so `npm test` (node --test) does not pick these up. Run with `npm run e2e`.

const star = (page, title, n) => page.getByRole('button', { name: `Rate ${title} ${n} stars`, exact: true });
const rows = (page) => page.locator('#books li');
const titles = (page) => page.locator('#books li .title');
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('books') || '[]'));

async function add(page, title) {
  await page.getByLabel('Book title').fill(title);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
}

async function seed(page, books, sortByRating) {
  await page.goto('/');
  await page.evaluate(([b, s]) => {
    localStorage.clear();
    localStorage.setItem('books', JSON.stringify(b));
    if (s !== undefined) localStorage.setItem('sortByRating', s);
  }, [books, sortByRating]);
  await page.reload();
}

// Checks the stars shown for a book: how many are filled, and that only star `rating` is pressed.
async function expectStars(page, title, rating) {
  for (let n = 1; n <= 5; n++) {
    await expect(star(page, title, n)).toHaveText(n <= rating ? '★' : '☆');
    await expect(star(page, title, n)).toHaveAttribute('aria-pressed', String(n === rating));
  }
}

const mixed = [
  { id: 'a', title: 'Dune', read: false, rating: 3 },
  { id: 'b', title: 'Emma', read: false },
  { id: 'c', title: 'Ulysses', read: false, rating: 5 },
  { id: 'd', title: 'Beloved', read: false, rating: 3 },
];

test('H4 Click the 4th star of "Dune" → 4 stars filled, star 4 pressed, same after a reload', async ({ page }) => {
  await seed(page, [{ id: 'a', title: 'Dune', read: false }]);
  await expectStars(page, 'Dune', 0);
  await star(page, 'Dune', 4).click();
  await expectStars(page, 'Dune', 4);
  expect((await stored(page))[0].rating).toBe(4);
  await page.reload();
  await expectStars(page, 'Dune', 4);
});

test('H5 Click the 4th star again → no stars filled, and the stored book has no rating', async ({ page }) => {
  await seed(page, [{ id: 'a', title: 'Dune', read: false, rating: 4 }]);
  await expectStars(page, 'Dune', 4);
  await star(page, 'Dune', 4).click();
  await expectStars(page, 'Dune', 0);
  expect('rating' in (await stored(page))[0]).toBe(false);
});

test('H6 Rated 4, click star 2 → rating 2', async ({ page }) => {
  await seed(page, [{ id: 'a', title: 'Dune', read: false, rating: 4 }]);
  await star(page, 'Dune', 2).click();
  await expectStars(page, 'Dune', 2);
  expect((await stored(page))[0].rating).toBe(2);
});

test('F4 Stored rating 7 and "3" → no error, 0 filled stars, star 3 on the "3" book stores the number 3', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e));
  await seed(page, [
    { id: 'a', title: 'Dune', read: false, rating: 7 },
    { id: 'b', title: 'Emma', read: false, rating: '3' },
  ]);
  await expectStars(page, 'Dune', 0);
  await expectStars(page, 'Emma', 0);
  // Left alone on load.
  expect((await stored(page)).map((b) => b.rating)).toEqual([7, '3']);
  await star(page, 'Emma', 3).click();
  await expectStars(page, 'Emma', 3);
  expect((await stored(page))[1].rating).toBe(3);
  expect(errors).toEqual([]);
});

test('F5 Old saved books with no rating field → they load unrated and are not rewritten on load', async ({ page }) => {
  const raw = JSON.stringify([{ id: 'a', title: 'Dune', read: true }, { id: 'b', title: 'Emma', read: false }]);
  await page.goto('/');
  await page.evaluate((r) => { localStorage.clear(); localStorage.setItem('books', r); }, raw);
  await page.reload();
  await expect(rows(page)).toHaveCount(2);
  await expectStars(page, 'Dune', 0);
  await expectStars(page, 'Emma', 0);
  expect(await page.evaluate(() => localStorage.getItem('books'))).toBe(raw);
});

test('E7 A read book can be rated, and its stars are not struck through or hidden', async ({ page }) => {
  await seed(page, [{ id: 'a', title: 'Dune', read: true }]);
  await expect(page.locator('#books li .title')).toHaveCSS('text-decoration-line', 'line-through');
  await star(page, 'Dune', 3).click();
  await expectStars(page, 'Dune', 3);
  for (let n = 1; n <= 5; n++) {
    await expect(star(page, 'Dune', n)).toBeVisible();
    await expect(star(page, 'Dune', n)).not.toHaveCSS('text-decoration-line', 'line-through');
  }
});

test('AC8 Each star reads "Rate <title> <n> stars", and only the star equal to the rating is pressed', async ({ page }) => {
  await seed(page, [{ id: 'a', title: 'Dune', read: false, rating: 2 }]);
  await expect(page.locator('#books li .stars button')).toHaveCount(5);
  for (let n = 1; n <= 5; n++) {
    await expect(star(page, 'Dune', n)).toHaveAttribute('type', 'button');
  }
  await expectStars(page, 'Dune', 2);
});

test('AC9 At 320px the stars wrap under the title and nothing scrolls sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const long = 'A very long book title that goes on and on well past eighty characters in total length';
  await seed(page, [{ id: 'a', title: 'Dune', read: false }, { id: 'b', title: long, read: false }]);
  for (const title of ['Dune', long]) {
    const row = rows(page).filter({ hasText: title });
    const t = await row.locator('.title').boundingBox();
    const s = await star(page, title, 1).boundingBox();
    expect(s.y).toBeGreaterThanOrEqual(t.y + t.height - 1);
    await expect(page.getByLabel(`Remove ${title}`)).toBeInViewport();
  }
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(sideways).toBe(false);
});

test('I1 Double-click a star → it sets and then clears, and the stored value matches the stars', async ({ page }) => {
  await seed(page, [{ id: 'a', title: 'Dune', read: false }]);
  await star(page, 'Dune', 4).dblclick();
  await expectStars(page, 'Dune', 0);
  expect('rating' in (await stored(page))[0]).toBe(false);
});

test('I2 Click stars on several books quickly → every stored rating matches its stars after a reload', async ({ page }) => {
  await seed(page, mixed.map(({ rating, ...b }) => b));
  const want = { Dune: 2, Emma: 5, Ulysses: 1, Beloved: 4 };
  for (const [title, n] of Object.entries(want)) await star(page, title, n).click();
  await page.reload();
  for (const [title, n] of Object.entries(want)) await expectStars(page, title, n);
  const byTitle = Object.fromEntries((await stored(page)).map((b) => [b.title, b.rating]));
  expect(byTitle).toEqual(want);
});
