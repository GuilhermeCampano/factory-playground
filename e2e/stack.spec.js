import { test, expect } from './openlibrary.js';

// Adding a book searches Open Library (BOOK-04): answer every search with no matches.
test.beforeEach(({ search }) => search.answer({ fixture: 'search-empty.json' }));

// The web app and the API run as two services on two ports (playwright.config.js starts both).

test('the footer names the release the API runs', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#version')).toHaveText('Version e2e0000');
});

test('the list still works when the API does not answer, and the footer stays empty', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e));
  await page.route('**/api/version', (route) => route.abort());
  await page.goto('/');
  await page.getByLabel('Book title').fill('Dune');
  await page.getByRole('button', { name: 'Add' }).click();
  await expect(page.locator('#books li')).toHaveCount(1);
  await expect(page.locator('#version')).toHaveText('');
  expect(errors).toEqual([]);
});
