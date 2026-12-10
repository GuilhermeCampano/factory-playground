import { detailsOf } from './list.js';

const SEARCH = 'https://openlibrary.org/search.json';
const FIELDS = 'key,title,author_name,first_publish_year,cover_i';
const LIMIT = 5;

const NONE = () => ({ kind: 'none' });
const FAILED = () => ({ kind: 'failed' });

// Asks Open Library for a title's matches. Always resolves to one of
// { kind: 'matches', matches }, { kind: 'none' }, { kind: 'failed' }, { kind: 'timeout' } or { kind: 'aborted' };
// it never throws and never rejects.
export function searchCatalog(title, options) {
  const opts = options !== null && typeof options === 'object' ? options : {};
  const fetchFn = opts.fetch ?? globalThis.fetch;
  const signal = isSignal(opts.signal) ? opts.signal : null;
  const timeoutMs = opts.timeoutMs ?? 8000;

  if (typeof title !== 'string' || title.trim() === '') return Promise.resolve(NONE());
  if (signal?.aborted) return Promise.resolve({ kind: 'aborted' });

  const url = `${SEARCH}?title=${encodeURIComponent(title)}&fields=${FIELDS}&limit=${LIMIT}`;

  return new Promise((resolve) => {
    const controller = new AbortController();
    let settled = false;
    let timer;
    const onAbort = () => settle({ kind: 'aborted' }, true);

    function settle(result, cancel) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      if (cancel) controller.abort();
      resolve(result);
    }

    timer = setTimeout(() => settle({ kind: 'timeout' }, true), timeoutMs);
    signal?.addEventListener('abort', onAbort);
    request(fetchFn, url, controller.signal).then(
      (result) => settle(result, false),
      () => settle(FAILED(), false),
    );
  });
}

function isSignal(s) {
  return s !== null && typeof s === 'object' && typeof s.addEventListener === 'function'
    && typeof s.removeEventListener === 'function';
}

// The fetch and the body read; anything they throw becomes a rejection the caller maps to `failed`.
async function request(fetchFn, url, signal) {
  const res = await fetchFn(url, { method: 'GET', signal });
  const status = res?.status;
  if (!Number.isInteger(status) || status < 200 || status > 299) return FAILED();
  return toResult(await res.json());
}

function toResult(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body) || !Array.isArray(body.docs)) return FAILED();
  const matches = [];
  for (const doc of body.docs) {
    if (matches.length === LIMIT) break;
    const match = matchOf(doc);
    if (match) matches.push(match);
  }
  return matches.length ? { kind: 'matches', matches } : NONE();
}

function matchOf(doc) {
  if (doc === null || typeof doc !== 'object' || Array.isArray(doc)) return null;
  if (typeof doc.title !== 'string' || doc.title === '') return null;
  const details = detailsOf({
    details: { key: doc.key, authors: doc.author_name, year: doc.first_publish_year, coverId: doc.cover_i },
  });
  return details ? { title: doc.title, details } : null;
}
