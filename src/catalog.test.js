import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { searchCatalog } from './catalog.js';
import { detailsOf } from './list.js';

// Fake fetch helpers: no test talks to the real Open Library.
const url = (t) =>
  `https://openlibrary.org/search.json?title=${encodeURIComponent(t)}&fields=key,title,author_name,first_publish_year,cover_i&limit=5`;

function fakeFetch(answer) {
  const calls = [];
  const fn = (...args) => {
    calls.push(args);
    return typeof answer === 'function' ? answer(...args) : answer;
  };
  fn.calls = calls;
  return fn;
}

const reply = (body, status = 200) =>
  Promise.resolve({ status, ok: status >= 200 && status < 300, json: () => Promise.resolve(body) });
const raw = (text, status = 200) => Promise.resolve(new Response(text, { status }));
const never = () => new Promise(() => {});

const doc = (n, extra = {}) => ({
  key: `/works/OL${n}W`,
  title: `Book ${n}`,
  author_name: [`Author ${n}`],
  first_publish_year: 1960 + n,
  cover_i: 100 + n,
  ...extra,
});

test('H1 200 with three usable docs → matches with details from detailsOf, in order', async () => {
  const docs = [doc(1), doc(2), doc(3)];
  const r = await searchCatalog('Dune', { fetch: fakeFetch(reply({ docs })) });
  assert.equal(r.kind, 'matches');
  assert.deepEqual(r.matches, docs.map((d) => ({
    title: d.title,
    details: detailsOf({ details: { key: d.key, authors: d.author_name, year: d.first_publish_year, coverId: d.cover_i } }),
  })));
  assert.deepEqual(r.matches[0].details, { key: '/works/OL1W', authors: ['Author 1'], year: 1961, coverId: 101 });
});

test('H2 the URL is exact; fetch called once with a GET, no body, no headers and a signal', async () => {
  const cases = {
    Dune: 'title=Dune',
    'The Left Hand of Darkness': 'title=The%20Left%20Hand%20of%20Darkness',
    'Rock & Roll?': 'title=Rock%20%26%20Roll%3F',
  };
  for (const [title, part] of Object.entries(cases)) {
    const f = fakeFetch(reply({ docs: [] }));
    await searchCatalog(title, { fetch: f });
    assert.equal(f.calls.length, 1);
    const [u, init] = f.calls[0];
    assert.equal(u, `https://openlibrary.org/search.json?${part}&fields=key,title,author_name,first_publish_year,cover_i&limit=5`);
    assert.equal(init.method, 'GET');
    assert.equal('body' in init, false);
    assert.equal('headers' in init, false);
    assert.ok(init.signal instanceof AbortSignal);
  }
});

test('H3 docs: [] → none', async () => {
  assert.deepEqual(await searchCatalog('Dune', { fetch: fakeFetch(reply({ docs: [] })) }), { kind: 'none' });
});

test('H4 fetch never answers, timeoutMs 20 → timeout within 200 ms, fetch signal aborted', async () => {
  const f = fakeFetch(never);
  const start = performance.now();
  const r = await searchCatalog('Dune', { fetch: f, timeoutMs: 20 });
  assert.deepEqual(r, { kind: 'timeout' });
  assert.ok(performance.now() - start < 200);
  assert.equal(f.calls[0][1].signal.aborted, true);
});

test('H5 caller aborts while the request is out → aborted, even if fetch ignores it', async () => {
  const f = fakeFetch(never);
  const c = new AbortController();
  const p = searchCatalog('Dune', { fetch: f, signal: c.signal });
  await Promise.resolve();
  c.abort();
  assert.deepEqual(await p, { kind: 'aborted' });
  assert.equal(f.calls[0][1].signal.aborted, true);
});

test('F1 500, 429, 404, 503 → failed', async () => {
  for (const status of [500, 429, 404, 503]) {
    assert.deepEqual(await searchCatalog('Dune', { fetch: fakeFetch(reply({ docs: [doc(1)] }, status)) }), { kind: 'failed' });
  }
});

test('F2 fetch rejects or throws synchronously → failed, never a rejection', async () => {
  const rejects = fakeFetch(() => Promise.reject(new TypeError('Failed to fetch')));
  const throws = fakeFetch(() => { throw new TypeError('boom'); });
  assert.deepEqual(await searchCatalog('Dune', { fetch: rejects }), { kind: 'failed' });
  assert.deepEqual(await searchCatalog('Dune', { fetch: throws }), { kind: 'failed' });
});

test('F3 200 whose body is not JSON, not an object, or has no docs array → failed', async () => {
  for (const text of ['not json', 'null', '[]', '{}', '{"docs":"x"}', '{"docs":null}', '']) {
    assert.deepEqual(await searchCatalog('Dune', { fetch: fakeFetch(() => raw(text)) }), { kind: 'failed' }, text);
  }
  assert.deepEqual(await searchCatalog('Dune', { fetch: fakeFetch(() => raw(null, 204)) }), { kind: 'failed' });
});

test('F4 docs that are all unusable → none', async () => {
  const { title: _t, ...noTitle } = doc(3);
  const { key: _k, ...noKey } = doc(6);
  const docs = [null, 'x', noTitle, doc(4, { title: '' }), doc(5, { title: 42 }), noKey,
    doc(7, { key: '/books/OL1M' }), doc(8, { key: '.evil.com/works/OL1W' })];
  assert.deepEqual(await searchCatalog('Dune', { fetch: fakeFetch(reply({ docs })) }), { kind: 'none' });
});

test('F5 bad author, year and cover and an extra field → details { key, authors: [] } only', async () => {
  const d = doc(1, { author_name: 'x', first_publish_year: '1965', cover_i: 0, cover_url: 'https://evil.com/x.jpg' });
  const r = await searchCatalog('Dune', { fetch: fakeFetch(reply({ docs: [d] })) });
  assert.deepEqual(r, { kind: 'matches', matches: [{ title: 'Book 1', details: { key: '/works/OL1W', authors: [] } }] });
});

test('F6 blank or non-string title → none, fetch not called', async () => {
  for (const title of ['', '   ', undefined, null, 42, {}]) {
    const f = fakeFetch(reply({ docs: [doc(1)] }));
    assert.deepEqual(await searchCatalog(title, { fetch: f }), { kind: 'none' });
    assert.equal(f.calls.length, 0);
  }
});

test('F7 json() rejects → failed; json() never resolves with timeoutMs 20 → timeout', async () => {
  const rejects = fakeFetch(() => Promise.resolve({ status: 200, ok: true, json: () => Promise.reject(new SyntaxError('x')) }));
  const hangs = fakeFetch(() => Promise.resolve({ status: 200, ok: true, json: never }));
  assert.deepEqual(await searchCatalog('Dune', { fetch: rejects, timeoutMs: 20 }), { kind: 'failed' });
  assert.deepEqual(await searchCatalog('Dune', { fetch: hangs, timeoutMs: 20 }), { kind: 'timeout' });
});

test('E1 seven docs, two unusable → the first five usable, in order', async () => {
  const { title: _t, ...noTitle } = doc(2);
  const docs = [doc(1), noTitle, doc(3), doc(4, { key: '/books/OL1M' }), doc(5), doc(6), doc(7)];
  const r = await searchCatalog('Dune', { fetch: fakeFetch(reply({ docs })) });
  assert.deepEqual(r.matches.map((m) => m.details.key), ['/works/OL1W', '/works/OL3W', '/works/OL5W', '/works/OL6W', '/works/OL7W']);
});

test('E2 one usable doc → one match; eight usable → the first five', async () => {
  const one = await searchCatalog('Dune', { fetch: fakeFetch(reply({ docs: [doc(1)] })) });
  assert.equal(one.matches.length, 1);
  const eight = await searchCatalog('Dune', { fetch: fakeFetch(reply({ docs: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => doc(n)) })) });
  assert.deepEqual(eight.matches.map((m) => m.title), ['Book 1', 'Book 2', 'Book 3', 'Book 4', 'Book 5']);
});

test('E3 special characters are encoded, so no other query parameter can be injected', async () => {
  const title = `a&limit=100#x?y=z+1 "q" 'r' Мастер и Маргарита 📚&fields=key`;
  const f = fakeFetch(reply({ docs: [] }));
  await searchCatalog(title, { fetch: f });
  const u = f.calls[0][0];
  assert.equal(u, url(title));
  const parsed = new URL(u);
  assert.equal(parsed.hash, '');
  assert.deepEqual([...parsed.searchParams.keys()], ['title', 'fields', 'limit']);
  assert.equal(parsed.searchParams.get('title'), title);
  assert.equal(parsed.searchParams.get('limit'), '5');
});

test('E4 no timeoutMs → timeout only after 8000 ms (mock timers)', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let result;
  searchCatalog('Dune', { fetch: fakeFetch(never) }).then((r) => { result = r; });
  t.mock.timers.tick(7999);
  await new Promise((r) => setImmediate(r));
  assert.equal(result, undefined);
  t.mock.timers.tick(1);
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(result, { kind: 'timeout' });
});

test('E5 no fetch option → globalThis.fetch, called as a plain function with the same URL', async (t) => {
  const seen = [];
  t.mock.method(globalThis, 'fetch', function (u, init) {
    seen.push({ self: this, u, init });
    return reply({ docs: [doc(1)] });
  });
  const r1 = await searchCatalog('Dune', {});
  const r2 = await searchCatalog('Dune');
  assert.equal(r1.kind, 'matches');
  assert.equal(r2.kind, 'matches');
  assert.equal(seen.length, 2);
  for (const s of seen) {
    assert.equal(s.self, undefined);
    assert.equal(s.u, url('Dune'));
    assert.equal(s.init.method, 'GET');
  }
});

test('E6 a title is passed through verbatim, neither escaped nor stripped', async () => {
  const title = '<img src=x onerror=alert(1)>';
  const r = await searchCatalog('Dune', { fetch: fakeFetch(reply({ docs: [doc(1, { title })] })) });
  assert.equal(r.matches[0].title, title);
});

test('I1 signal already aborted → aborted, fetch not called', async () => {
  const c = new AbortController();
  c.abort();
  const f = fakeFetch(reply({ docs: [doc(1)] }));
  assert.deepEqual(await searchCatalog('Dune', { fetch: f, signal: c.signal }), { kind: 'aborted' });
  assert.equal(f.calls.length, 0);
});

test('I2 abort after the answer or after a timeout → the first result stands', async () => {
  const c1 = new AbortController();
  const p1 = searchCatalog('Dune', { fetch: fakeFetch(reply({ docs: [doc(1)] })), signal: c1.signal });
  const r1 = await p1;
  c1.abort();
  assert.equal(r1.kind, 'matches');
  assert.equal((await p1).kind, 'matches');

  const c2 = new AbortController();
  const f = fakeFetch(never);
  const p2 = searchCatalog('Dune', { fetch: f, signal: c2.signal, timeoutMs: 20 });
  assert.deepEqual(await p2, { kind: 'timeout' });
  c2.abort();
  assert.deepEqual(await p2, { kind: 'timeout' });
});

test('I3 two searches at once, one aborted → each resolves to its own result', async () => {
  let answer;
  const slow = fakeFetch(() => new Promise((r) => { answer = r; }));
  const c1 = new AbortController();
  const c2 = new AbortController();
  const p1 = searchCatalog('Dune', { fetch: fakeFetch(never), signal: c1.signal });
  const p2 = searchCatalog('Emma', { fetch: slow, signal: c2.signal });
  c1.abort();
  assert.deepEqual(await p1, { kind: 'aborted' });
  answer(await reply({ docs: [doc(2)] }));
  const r2 = await p2;
  assert.equal(r2.kind, 'matches');
  assert.equal(slow.calls[0][1].signal.aborted, false);
});

test('I4 after any result no timer or abort listener is left behind', async (t) => {
  const live = new Set();
  const realSet = globalThis.setTimeout;
  const realClear = globalThis.clearTimeout;
  t.mock.method(globalThis, 'setTimeout', (fn, ms) => {
    const id = realSet(() => { live.delete(id); fn(); }, ms);
    live.add(id);
    return id;
  });
  t.mock.method(globalThis, 'clearTimeout', (id) => { live.delete(id); realClear(id); });

  const fetches = [
    fakeFetch(reply({ docs: [doc(1)] })),
    fakeFetch(reply({ docs: [] })),
    fakeFetch(reply({}, 500)),
    fakeFetch(() => Promise.reject(new TypeError('x'))),
  ];
  for (const f of fetches) {
    const c = new AbortController();
    const add = t.mock.method(c.signal, 'addEventListener');
    const remove = t.mock.method(c.signal, 'removeEventListener');
    await searchCatalog('Dune', { fetch: f, signal: c.signal });
    assert.equal(live.size, 0, 'timer cleared');
    assert.equal(add.mock.callCount(), 1);
    assert.equal(remove.mock.callCount(), 1);
    assert.equal(remove.mock.calls[0].arguments[1], add.mock.calls[0].arguments[1]);
  }

  const c = new AbortController();
  const remove = t.mock.method(c.signal, 'removeEventListener');
  const p = searchCatalog('Dune', { fetch: fakeFetch(never), signal: c.signal });
  c.abort();
  await p;
  assert.equal(live.size, 0, 'timer cleared after abort');
  assert.equal(remove.mock.callCount(), 1);
});

test('P1 one search sends exactly one request, with no retry after failed, 429 or timeout', async () => {
  for (const [answer, timeoutMs] of [[() => reply({}, 500), 8000], [() => reply({}, 429), 8000], [never, 20]]) {
    const f = fakeFetch(answer);
    await searchCatalog('Dune', { fetch: f, timeoutMs });
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(f.calls.length, 1);
  }
});

test('P2 a 200 with 100 docs → five matches in well under 50 ms', async () => {
  const docs = Array.from({ length: 100 }, (_, i) => doc(i + 1));
  const start = performance.now();
  const r = await searchCatalog('Dune', { fetch: fakeFetch(reply({ docs })) });
  assert.ok(performance.now() - start < 50);
  assert.equal(r.matches.length, 5);
});
