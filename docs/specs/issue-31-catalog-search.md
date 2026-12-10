---
format: factory/spec@1
code: BOOK-02
issue: '#31'
title: Catalog search
epic: BOOK
serves: [FR-2, FR-5, FR-11, NFR-1, NFR-4]
impact: low
impact_reason: A new pure module the page doesn't call yet, plus a review-lens note; no stored data, API route, workflow or factory.json changes.
status: done
baseline: '38653a6'
review_round: 2
updated: 2026-12-10
---
# Catalog search (#31)

## Why
The matches panel (BOOK-04) and Find details (BOOK-05) need one tested way to ask Open Library for a title's matches.
That way must always give back one plain answer, never an exception, so that every panel state has a single source
(AD-1, AD-3).

## What changes
A new `src/catalog.js` exports `searchCatalog(title, { fetch, signal, timeoutMs = 8000 })`. It resolves to one of
`matches`, `none`, `failed`, `timeout` or `aborted`, with each match's details checked by `detailsOf` from `src/list.js`.
Tests in `src/catalog.test.js` use a fake `fetch` only. `docs/review/dependency-free.md` now allows the two Open Library
origins. Nothing on the page changes yet.

## Boundaries
- Always: `searchCatalog` never throws and never rejects, whatever `fetch`, the body or the signal do. It sends one
  GET to the exact URL in AC2 with no custom headers and no body, so the request stays a simple CORS request and
  carries only the title (NFR-1). It passes a signal to `fetch` so a timed-out or aborted request is cancelled. The
  timeout covers reading the body too. Every timer is cleared and every abort listener is removed once it settles, so
  a test run never waits 8 s for a timer it no longer needs. Details are built only through `detailsOf` (NFR-4).
- Always: with no `fetch` option it uses the browser's `fetch`. It calls `fetch` as a plain function, never as a
  method of the options object, because `opts.fetch(url)` with the real `window.fetch` throws "Illegal invocation".
- Never: touch `index.html`, `src/list.js`, the API or localStorage. Never retry by itself, cache answers, add a
  dependency, or call the real Open Library in any test (AD-4). Never send a read state, rating, id or any title but
  the one given.

## Acceptance criteria
- AC1 Given a fake `fetch` answering `200` with three usable docs, when `searchCatalog('Dune', { fetch })`, then it
  resolves to `{ kind: 'matches', matches }` with three `{ title, details }` in the answer's order. Each `details` is
  `detailsOf({ details: { key, authors: author_name, year: first_publish_year, coverId: cover_i } })` for its doc.
- AC2 Given any title, when `searchCatalog` calls `fetch`, then it calls it once, and the URL is exactly
  `https://openlibrary.org/search.json?title=<encodeURIComponent(title)>&fields=key,title,author_name,first_publish_year,cover_i&limit=5`.
  `Dune` gives `title=Dune`, `The Left Hand of Darkness` gives `title=The%20Left%20Hand%20of%20Darkness`, and
  `Rock & Roll?` gives `title=Rock%20%26%20Roll%3F`.
- AC3 A doc is usable when it is an object, its `title` is a non-empty string, and `detailsOf` accepts its `key` (the
  whole of `^/works/OL\d+W$`). Given seven docs of which two are unusable (one without a `title`, one with key
  `/books/OL1M`), when `searchCatalog`, then the matches are the first five usable docs, in order. Given more than five
  usable docs, then only the first five are kept.
- AC4 Given `docs: []`, or docs none of which are usable, when `searchCatalog`, then it resolves to `{ kind: 'none' }`.
- AC5 Given a `500`, a `429`, any other answer that is not 2xx, a `fetch` that rejects or throws when called, a body
  that is not JSON, or a 2xx whose body is not an object or whose `docs` is missing or not an array, when
  `searchCatalog`, then it resolves to `{ kind: 'failed' }`.
- AC6 Given a `fetch` that never answers (and ignores its signal) and `timeoutMs: 20`, when `searchCatalog`, then it
  resolves to `{ kind: 'timeout' }` within 200 ms, and the signal it gave `fetch` is aborted. Given no `timeoutMs`,
  then the limit is 8000 ms, proved with `node:test` mock timers rather than a real 8-second wait.
- AC7 Given a caller's `signal` that is aborted while the request is out, even if `fetch` ignores it, when
  `searchCatalog`, then it resolves to `{ kind: 'aborted' }` at once. Given a signal that is already aborted, then it
  resolves to `{ kind: 'aborted' }` without calling `fetch`.
- AC8 Given a blank or non-string title, when `searchCatalog`, then it resolves to `{ kind: 'none' }` without calling
  `fetch`.
- AC9 `docs/review/dependency-free.md` allows a `fetch` to `https://openlibrary.org` and images from
  `https://covers.openlibrary.org` and the `archive.org` addresses it redirects to. It still flags any other origin
  and any script, font or style from another origin.

## Code map
- `src/catalog.js` – new: `searchCatalog`, the only code that talks to Open Library's search (AD-1, AD-3).
- `src/catalog.test.js` – new: `node:test` tests with a fake `fetch`.
- `src/list.js` – `detailsOf`, imported to check each match's details (read only).
- `docs/review/dependency-free.md` – the review lens; gains the allowed origins.
- `docs/product/architecture.md` – the Open Library contract, AD-1, AD-3 and AD-4 (read only).

## Tasks
- [x] 1 `src/catalog.js` – add `searchCatalog` as AC1–AC8 and the Boundaries say. It races the request (fetch and
  body read) against the timeout and the caller's signal, aborts its own controller when the time limit or the
  caller's abort comes first, and maps each outcome to a result – one plain answer for every panel state.
- [x] 2 `src/catalog.test.js` – one test per QA matrix row marked `unit`, named by its row id, using fake `fetch`
  functions that record their calls – proves the contract without the network.
- [x] 3 `docs/review/dependency-free.md` – reword the "no page loads … from another origin" rule as AC9 says, naming
  AD-1 – so the reviewer doesn't flag the catalog search and covers.

## QA matrix
- [ ] H1 `200` with three usable docs → `matches` with three `{ title, details }` in order, details equal to `detailsOf` of the mapped fields (check: unit)
- [ ] H2 The URL for `Dune`, `The Left Hand of Darkness` and `Rock & Roll?` → exactly the AC2 strings; `fetch` called once with a GET, no body, no headers option, and a signal (check: unit)
- [ ] H3 `docs: []` → `none` (check: unit)
- [ ] H4 `fetch` never answers with `timeoutMs: 20` → `timeout` within 200 ms; the signal passed to `fetch` is aborted (check: unit)
- [ ] H5 Caller aborts while the request is out → `aborted` (check: unit)
- [ ] H6 The review lens → allows `fetch` to `https://openlibrary.org` and images from `https://covers.openlibrary.org` and `archive.org`; still forbids scripts, fonts and styles from another origin (check: manual)
- [ ] W1 n/a: no sign-in or roles; Open Library is called anonymously from the reader's browser
- [ ] F1 `500`, `429`, `404`, `503` → `failed` (check: unit)
- [ ] F2 `fetch` rejects (network error, CORS refused) or throws synchronously → `failed`, never a rejection (check: unit)
- [ ] F3 `200` with body `not json`, `null`, `[]`, `{}`, `{ docs: 'x' }`, `{ docs: null }` → `failed` (check: unit)
- [ ] F4 Docs that are all unusable: `null`, `'x'`, no `title`, `title: ''`, `title: 42`, no `key`, `key: '/books/OL1M'`, `key: '.evil.com/works/OL1W'` → `none` (check: unit)
- [ ] F5 A usable doc with `author_name: 'x'`, `first_publish_year: '1965'`, `cover_i: 0` and an extra `cover_url: 'https://evil.com/x.jpg'` → a match whose details are `{ key, authors: [] }`, with no year, cover id or extra field (NFR-4) (check: unit)
- [ ] F6 Blank title `''`, `'   '`, or a non-string → `none`, `fetch` not called (check: unit)
- [ ] F7 The body read (`json()`) rejects or never resolves with `timeoutMs: 20` → `failed` or `timeout`, never a rejection (check: unit)
- [ ] E1 Seven docs, two unusable (AC3) → the first five usable, in order (check: unit)
- [ ] E2 One usable doc → `matches` with one; eight usable docs → the first five (check: unit)
- [ ] E3 A title with `&`, `?`, `#`, `=`, `+`, quotes, non-Latin letters (`Мастер и Маргарита`) and an emoji → encoded with `encodeURIComponent`, so no other query parameter can be injected (check: unit)
- [ ] E4 No `timeoutMs` → `timeout` only after 8000 ms, checked with `mock.timers` (still pending at 7999 ms) (check: unit)
- [ ] E5 No `fetch` option → `globalThis.fetch` is used, called as a plain function, with the same URL (check: unit)
- [ ] E6 A doc's `title` is passed through as text: `<img src=x onerror=alert(1)>` comes back verbatim, neither escaped nor stripped (BOOK-04 sets it with `textContent`) (check: unit)
- [ ] I1 Signal already aborted before the call → `aborted`, `fetch` not called (check: unit)
- [ ] I2 Abort after the answer resolved → the result stays the first one; abort after a timeout → stays `timeout` (check: unit)
- [ ] I3 Two searches running at once, one aborted → each resolves to its own result; neither affects the other (check: unit)
- [ ] I4 After any result, no timer or abort listener is left behind: a test file with the default 8 s limit ends at once (check: unit)
- [ ] A1 n/a: no page change. The text a screen reader will read (match titles, author names) is passed through verbatim for BOOK-04 to set with `textContent` (E6)
- [ ] P1 One search sends exactly one request, with no retry after `failed`, `429` or `timeout` (check: unit)
- [ ] P2 A `200` with 100 docs → resolves with five matches in well under 50 ms (check: unit)

## Verification
- `npm run check` → every file parses, `src/catalog.js` included
- `npm run test:web` → all tests pass, the new `src/catalog.test.js` rows among them, in seconds rather than 8 s
- `npm test` → all tests pass
- `grep -rn "openlibrary.org" src/*.test.js` → only fake-`fetch` URLs asserted as strings; no test makes a real request

## Deferred items
- DW-1 importBooks drops `details` on import: left, this story only reads `detailsOf` from `src/list.js`; BOOK-06 (#35) settles it.

## Assumptions
- A blank or non-string title resolves to `none` without a request (AC8). The issue doesn't cover it, the page never
  sends one (`addBook` refuses blank titles), and `none` is the safe answer that sends nothing.
- "URL-encoded" means `encodeURIComponent` (a space is `%20`, not `+`); the `fields` list keeps its commas literal, as
  the issue writes it.
- Any 2xx counts as an answer (AD-1's contract says "not 2xx" is `failed`), so a `204` with no body reads as `failed`
  because the body isn't JSON.
- When no `fetch` is passed, `searchCatalog` uses `globalThis.fetch`, so the page can call it with just
  `{ signal }`. AD-1's "takes `fetch` as an argument" holds for the tests.
- A match's `title` is Open Library's `title` as sent, not trimmed or length-capped. The panel shows it as text, and
  AD-3 names no limit.

## Review log

### Round 1 · 2026-12-10
Reviewers: builder: solo
Findings:
- B1 [blocker] `scripts/build-site.test.js` lists every file the site build ships, and `npm test` failed once `src/catalog.js` existed. Patched by adding `./src/catalog.js` to the list. The spec's code map does not name this file. (scripts/build-site.test.js:22) → fixed
- N1 [nit] A `timeoutMs` above 2^31−1 ms is treated by Node's `setTimeout` as 1 ms, so the search would time out at once. No caller passes one; the default is 8000. (src/catalog.js:39) → posted
Fixed: the Builder patched its own findings before opening the PR

### Round 2 · 2026-12-10
Reviewers: solo
Findings:
- none
Fixed: nothing

## Run result

Score: 24 / 24 passed
PR: #40
Evidence: .factory/evidence/31/evidence.json
Fix rounds: 0
