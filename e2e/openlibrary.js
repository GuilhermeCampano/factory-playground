// AD-4: no browser test or screenshot reaches Open Library. routeOpenLibrary answers cover requests
// for the fixture ids from e2e/fixtures/ (404 for any other id) and records and aborts every other
// request to openlibrary.org or covers.openlibrary.org. Every spec imports `test` and `expect` from
// here, so the guard runs for each test and fails it when anything was recorded.
import { readFileSync } from 'node:fs';
import { test as base, expect } from '@playwright/test';

export { seededBooks, DUNE } from './fixtures/books.js';

const fixtures = new URL('./fixtures/', import.meta.url);
export const coverIds = [11481354, 6979861];
const covers = new Map(coverIds.map((id) => [String(id), readFileSync(new URL(`cover-${id}.svg`, fixtures))]));
const COVER = /^\/b\/id\/(\d+)-M\.jpg$/;
const isOpenLibrary = (url) => url.protocol === 'https:' && (url.hostname === 'openlibrary.org' || url.hostname === 'covers.openlibrary.org');

// target: a Page or a BrowserContext. Returns { answered, unrouted }: the URLs answered and the ones refused.
export async function routeOpenLibrary(target) {
  const log = { answered: [], unrouted: [] };
  await target.route(isOpenLibrary, (route) => {
    const href = route.request().url();
    const url = new URL(href);
    const m = url.hostname === 'covers.openlibrary.org' && url.search === '?default=false' ? COVER.exec(url.pathname) : null;
    if (!m) {
      log.unrouted.push(href);
      return route.abort();
    }
    log.answered.push(href);
    const body = covers.get(m[1]);
    if (!body) return route.fulfill({ status: 404, contentType: 'text/plain', body: 'Not found' });
    return route.fulfill({ status: 200, contentType: 'image/svg+xml', body });
  });
  return log;
}

export const test = base.extend({
  openLibrary: [async ({ context }, use) => {
    const log = await routeOpenLibrary(context);
    await use(log);
    expect(log.unrouted, 'requests to Open Library that no route answered (AD-4)').toEqual([]);
  }, { auto: true }],
});

export { expect };
