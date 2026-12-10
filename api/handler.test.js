import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from './handler.js';

const get = (handle, path, init) => handle(new Request(`http://api.test${path}`, init));

test('GET /api/health answers ok', async () => {
  const res = await get(createHandler(), '/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(res.headers.get('cache-control'), 'no-store');
});

test('GET /api/version names the build it runs, or nulls in dev', async () => {
  const dev = await get(createHandler(), '/api/version');
  assert.deepEqual(await dev.json(), { sha: null, builtAt: null });
  const built = await get(createHandler({ build: { sha: 'abc1234', builtAt: '2026-12-10T00:00:00Z' } }), '/api/version');
  assert.deepEqual(await built.json(), { sha: 'abc1234', builtAt: '2026-12-10T00:00:00Z' });
});

test('an unknown path is a 404 problem', async () => {
  const res = await get(createHandler(), '/api/nope');
  assert.equal(res.status, 404);
  assert.match(res.headers.get('content-type'), /^application\/problem\+json/);
  const body = await res.json();
  assert.equal(body.type, 'urn:reading-list:problem:not-found');
  assert.equal(body.status, 404);
});

test('a known path with the wrong method is a 405 problem', async () => {
  const res = await get(createHandler(), '/api/health', { method: 'POST' });
  assert.equal(res.status, 405);
  assert.equal((await res.json()).type, 'urn:reading-list:problem:method-not-allowed');
});

test('CORS headers only when an origin is allowed', async () => {
  const closed = await get(createHandler(), '/api/health');
  assert.equal(closed.headers.get('access-control-allow-origin'), null);
  const open = await get(createHandler({ allowOrigin: 'http://localhost:5190' }), '/api/health');
  assert.equal(open.headers.get('access-control-allow-origin'), 'http://localhost:5190');
  const pre = await get(createHandler({ allowOrigin: 'http://localhost:5190' }), '/api/health', { method: 'OPTIONS' });
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('access-control-allow-methods'), 'GET');
});
