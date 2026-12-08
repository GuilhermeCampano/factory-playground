import { test, expect } from '@playwright/test';

// Star ratings and sort by rating (#4). Row ids are from docs/specs/issue-4-star-ratings-and-sort-by-rating.md.
// Named .spec.js so `npm test` (node --test) does not pick these up. Run with `npm run e2e`.

const star = (page, title, n) => page.getByRole('button', { name: `Rate ${title} ${n} stars`, exact: true });
const rows = (page) => page.locator('#books li');
const titles = (page) => page.locator('#books li .title');
const sortBox = (page) => page.getByLabel('Sort by rating');
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('books') || '[]'));
const storedSort = (page) => page.evaluate(() => localStorage.getItem('sortByRating'));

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

test('H7 Turn on "Sort by rating" with mixed ratings → highest first, unrated last, ties in added order', async ({ page }) => {
  await seed(page, mixed);
  await expect(titles(page)).toHaveText(['Dune', 'Emma', 'Ulysses', 'Beloved']);
  await sortBox(page).check();
  await expect(titles(page)).toHaveText(['Ulysses', 'Dune', 'Beloved', 'Emma']);
  expect((await stored(page)).map((b) => b.id)).toEqual(['a', 'b', 'c', 'd']);
  expect(await storedSort(page)).toBe('1');
});

test('H8 Sort on, reload → the checkbox is still checked and the list is still sorted', async ({ page }) => {
  await seed(page, mixed);
  await sortBox(page).check();
  await page.reload();
  await expect(sortBox(page)).toBeChecked();
  await expect(titles(page)).toHaveText(['Ulysses', 'Dune', 'Beloved', 'Emma']);
});

test('H9 Sort on, then off → added order again, and sortByRating is absent from localStorage', async ({ page }) => {
  await seed(page, mixed, '1');
  await expect(sortBox(page)).toBeChecked();
  await expect(titles(page)).toHaveText(['Ulysses', 'Dune', 'Beloved', 'Emma']);
  await sortBox(page).uncheck();
  await expect(titles(page)).toHaveText(['Dune', 'Emma', 'Ulysses', 'Beloved']);
  expect(await storedSort(page)).toBeNull();
});

test('H10 Sort on, change a rating → the row moves to its new place at once', async ({ page }) => {
  await seed(page, mixed, '1');
  await star(page, 'Emma', 4).click();
  await expect(titles(page)).toHaveText(['Ulysses', 'Emma', 'Dune', 'Beloved']);
  await star(page, 'Ulysses', 5).click(); // clears Ulysses
  await expect(titles(page)).toHaveText(['Emma', 'Dune', 'Beloved', 'Ulysses']);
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

for (const stray of ['true', '0']) {
  test(`F6 sortByRating holds "${stray}" → treated as off, with no error`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e));
    await seed(page, mixed, stray);
    await expect(sortBox(page)).not.toBeChecked();
    await expect(titles(page)).toHaveText(['Dune', 'Emma', 'Ulysses', 'Beloved']);
    expect(errors).toEqual([]);
  });
}

test('E1 Empty list → the toggle shows and can be switched, and the status line stays empty', async ({ page }) => {
  await seed(page, []);
  await expect(sortBox(page)).toBeVisible();
  await sortBox(page).check();
  expect(await storedSort(page)).toBe('1');
  await expect(page.locator('#left')).toHaveText('');
  await expect(rows(page)).toHaveCount(0);
  await sortBox(page).uncheck();
  expect(await storedSort(page)).toBeNull();
  await expect(page.locator('#left')).toHaveText('');
});

test('E2 One book, sort on → it shows, and its stars work', async ({ page }) => {
  await seed(page, [{ id: 'a', title: 'Dune', read: false }], '1');
  await expect(titles(page)).toHaveText(['Dune']);
  await star(page, 'Dune', 5).click();
  await expectStars(page, 'Dune', 5);
  await expect(titles(page)).toHaveText(['Dune']);
});

test('E5 Sort on, add a new book → it appears at the bottom with the unrated books', async ({ page }) => {
  await seed(page, mixed, '1');
  await add(page, 'Middlemarch');
  await expect(titles(page)).toHaveText(['Ulysses', 'Dune', 'Beloved', 'Emma', 'Middlemarch']);
});

test('E6 Sort on, tick or remove a book → the list stays sorted and the status line is right', async ({ page }) => {
  await seed(page, mixed, '1');
  await expect(page.locator('#left')).toHaveText('4 of 4 left to read');
  await page.getByLabel('Read Dune').check();
  await expect(titles(page)).toHaveText(['Ulysses', 'Dune', 'Beloved', 'Emma']);
  await expect(page.locator('#left')).toHaveText('3 of 4 left to read');
  await page.getByLabel('Remove Ulysses').click();
  await expect(titles(page)).toHaveText(['Dune', 'Beloved', 'Emma']);
  await expect(page.locator('#left')).toHaveText('2 of 3 left to read');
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

test('A1 Keyboard: Tab reaches each star, Enter or Space rates, and focus stays on the star even when the row moves', async ({ page }) => {
  await seed(page, mixed, '1');
  // Order: Ulysses, Dune, Beloved, Emma. Tab from "Read Emma" through Emma's stars.
  await page.getByLabel('Read Emma').focus();
  for (let n = 1; n <= 5; n++) {
    await page.keyboard.press('Tab');
    await expect(star(page, 'Emma', n)).toBeFocused();
  }
  await page.keyboard.press('Shift+Tab'); // star 4
  await expect(star(page, 'Emma', 4)).toBeFocused();
  await page.keyboard.press('Enter');
  // Emma moves up to second place; focus follows it.
  await expect(titles(page)).toHaveText(['Ulysses', 'Emma', 'Dune', 'Beloved']);
  await expectStars(page, 'Emma', 4);
  await expect(star(page, 'Emma', 4)).toBeFocused();
  await page.keyboard.press('Tab'); // star 5
  await page.keyboard.press('Space');
  // Tied with Ulysses at 5, Emma was added first, so it moves to the top.
  await expect(titles(page)).toHaveText(['Emma', 'Ulysses', 'Dune', 'Beloved']);
  await expectStars(page, 'Emma', 5);
  await expect(star(page, 'Emma', 5)).toBeFocused();
});
