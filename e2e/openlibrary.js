// AD-4: no browser test or screenshot reaches Open Library. routeOpenLibrary answers cover requests
// for the fixture ids from e2e/fixtures/ (404 for any other id) and records and aborts every other
// request to openlibrary.org or covers.openlibrary.org. Every spec imports `test` and `expect` from
// here, so the guard runs for each test and fails it when anything was recorded.
// A test that takes the `search` fixture answers openlibrary.org/search.json itself (routeSearch):
// until it says how, a search is still refused and recorded as unrouted.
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

const isSearch = (url) => url.protocol === 'https:' && url.hostname === 'openlibrary.org' && url.pathname === '/search.json';
// The page is on another origin, so an answer must allow it, as Open Library's does.
const CORS = { 'access-control-allow-origin': '*' };

// An answer: { fixture: 'search-dune.json' } (a file in e2e/fixtures/), { json: value }, { status, body }
// (a raw body, 200 by default) or { abort: true } (a network error).
function answerWith(route, answer) {
  if (answer.abort) return route.abort();
  if (answer.fixture) {
    const body = readFileSync(new URL(answer.fixture, fixtures));
    return route.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body });
  }
  if ('json' in answer) return route.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify(answer.json) });
  return route.fulfill({ status: answer.status ?? 200, contentType: answer.contentType ?? 'text/plain', headers: CORS, body: answer.body ?? '' });
}

// Answers openlibrary.org/search.json on target (a Page or a BrowserContext), registered after the guard
// so it goes first. search.answer(a) sets the answer for every later search: an answer above, a function
// from the request URL to one, or 'hold' to keep each request open until the test calls
// search.held[i].release(answer). search.requests lists every search URL; search.aborted the ones the page
// aborted. With no answer set, a search is refused and recorded in log.unrouted, so the test fails.
export async function routeSearch(target, log) {
  const search = { requests: [], held: [], aborted: [], current: null, answer(a) { this.current = a; } };
  target.on('requestfailed', (request) => {
    if (isSearch(new URL(request.url()))) search.aborted.push(request.url());
  });
  await target.route(isSearch, (route) => {
    const href = route.request().url();
    search.requests.push(href);
    const a = typeof search.current === 'function' ? search.current(href) : search.current;
    if (a === null || a === undefined) {
      log.unrouted.push(href);
      return route.abort();
    }
    if (a === 'hold') {
      return new Promise((done) => {
        search.held.push({
          url: href,
          release: (answer) => answerWith(route, answer).catch(() => {}).then(done),
        });
      });
    }
    return answerWith(route, a);
  });
  return search;
}

export const test = base.extend({
  openLibrary: [async ({ context }, use) => {
    const log = await routeOpenLibrary(context);
    await use(log);
    expect(log.unrouted, 'requests to Open Library that no route answered (AD-4)').toEqual([]);
  }, { auto: true }],
  search: async ({ context, openLibrary }, use) => {
    await use(await routeSearch(context, openLibrary));
  },
});

export { expect };
