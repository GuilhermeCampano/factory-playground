import { test, expect } from './openlibrary.js';

// Adding a book searches Open Library (BOOK-04): answer every search with no matches.
test.beforeEach(({ search }) => search.answer({ fixture: 'search-empty.json' }));

// Named .spec.js so `npm test` (node --test) does not pick these up. Run with `npm run e2e`.

const line = (page) => page.locator('#left');

async function add(page, title) {
  await page.getByLabel('Book title').fill(title);
  await page.getByRole('button', { name: 'Add' }).click();
}

async function seed(page, books) {
  await page.goto('/');
  await page.evaluate((b) => localStorage.setItem('books', JSON.stringify(b)), books);
  await page.reload();
}

async function expectEmptyLine(page) {
  await expect(line(page)).toHaveText('');
  await expect(line(page)).not.toHaveAttribute('hidden');
  const box = await line(page).boundingBox();
  expect(box?.height ?? 0).toBe(0);
}

test('H3 No books → the line is empty, with no visible space', async ({ page }) => {
  await page.goto('/');
  await expectEmptyLine(page);
});

test('H4 Add a book, tick it, untick it, remove it → the line updates after each step without a reload', async ({ page }) => {
  await page.goto('/');
  await expect(line(page)).toHaveAttribute('aria-live', 'polite');
  // Mark the live region so we can prove render() keeps the same element, not a new one.
  await line(page).evaluate((el) => { el.dataset.original = 'yes'; });
  await add(page, 'Dune');
  await expect(line(page)).toHaveText('1 of 1 left to read');
  await page.getByLabel('Read Dune').check();
  await expect(line(page)).toHaveText('All read');
  await expect(line(page)).toHaveAttribute('aria-live', 'polite');
  await expect(line(page)).toHaveAttribute('data-original', 'yes');
  await page.getByLabel('Read Dune').uncheck();
  await expect(line(page)).toHaveText('1 of 1 left to read');
  await page.getByLabel('Remove Dune').click();
  await expectEmptyLine(page);
});

test('H5 Reload with a stored list → the line matches the list', async ({ page }) => {
  await seed(page, [
    { id: 'a', title: 'Dune', read: true },
    { id: 'b', title: 'Emma', read: false },
    { id: 'c', title: 'Ulysses', read: false },
  ]);
  await expect(line(page)).toHaveText('2 of 3 left to read');
  await page.reload();
  await expect(line(page)).toHaveText('2 of 3 left to read');
});

test('F2 Submitting an empty or whitespace title → list unchanged, line unchanged', async ({ page }) => {
  await page.goto('/');
  await add(page, 'Dune');
  await expect(line(page)).toHaveText('1 of 1 left to read');
  await add(page, '');
  await add(page, '   ');
  await expect(page.locator('#books li')).toHaveCount(1);
  await expect(line(page)).toHaveText('1 of 1 left to read');
});

test('F3 books in localStorage is missing → no books, so no line, and no error', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e));
  await page.goto('/');
  await page.evaluate(() => localStorage.removeItem('books'));
  await page.reload();
  await expect(page.locator('#books li')).toHaveCount(0);
  await expectEmptyLine(page);
  expect(errors).toEqual([]);
});

test('E3 Remove the last unread book from a list where the rest are read → switches to "All read"', async ({ page }) => {
  await seed(page, [
    { id: 'a', title: 'Dune', read: true },
    { id: 'b', title: 'Emma', read: true },
    { id: 'c', title: 'Ulysses', read: false },
  ]);
  await expect(line(page)).toHaveText('1 of 3 left to read');
  await page.getByLabel('Remove Ulysses').click();
  await expect(line(page)).toHaveText('All read');
});

test('E4 Remove the last book → the line disappears', async ({ page }) => {
  await seed(page, [{ id: 'a', title: 'Dune', read: false }]);
  await expect(line(page)).toHaveText('1 of 1 left to read');
  await page.getByLabel('Remove Dune').click();
  await expectEmptyLine(page);
});

test('I2 Fast repeated ticking → the line always matches the ticked state', async ({ page }) => {
  await seed(page, [
    { id: 'a', title: 'Dune', read: false },
    { id: 'b', title: 'Emma', read: false },
  ]);
  const box = page.getByLabel('Read Dune');
  for (let i = 0; i < 15; i++) await box.click();
  // 15 clicks from unread → read.
  await expect(box).toBeChecked();
  await expect(line(page)).toHaveText('1 of 2 left to read');
  for (let i = 0; i < 15; i++) await box.click();
  await expect(box).not.toBeChecked();
  await expect(line(page)).toHaveText('2 of 2 left to read');
});
