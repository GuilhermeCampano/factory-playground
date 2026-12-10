---
format: factory/spec@1
code: BOOK-01
issue: '#30'
title: Book details logic
epic: BOOK
serves: [FR-3, FR-7, NFR-2, NFR-4]
impact: high
impact_reason: Adds an optional `details` field to the books stored in localStorage and sets the one rule that reads it.
status: done
baseline: '217b25d'
review_round: 2
updated: 2026-12-10
---
# Book details logic (#30)

## Why
The book-details epic (BOOK) puts a catalog match's authors, year, cover and link on a book. The page, the catalog
search (BOOK-02) and the import (BOOK-06) all need one tested rule for what valid details are, so a hand-edited or
imported value can never make the page load an image or open a link from anywhere but Open Library (AD-2, NFR-4).

## What changes
`src/list.js` gains `detailsOf`, `setDetails`, `coverUrl`, `workUrl` and `detailsLine`, with tests in
`src/list.test.js`. The stored book gains an optional `details: { key, authors, year, coverId }`. Nothing on the page
changes yet: BOOK-03 draws the details.

## Boundaries
- Always: books without `details`, or with malformed `details`, keep their stored value byte for byte through every
  existing function and through `detailsOf` (NFR-2); every function returns new arrays and objects and never changes
  its input; addresses are built only from a numeric cover id and a work key, never read from stored data (NFR-4).
- Never: touch `index.html`, `importBooks`/`exportBooks` (BOOK-06 does the import), the API, or add a dependency;
  store a cover or link address; rewrite a malformed stored `details` on read.

## Acceptance criteria
- AC1 Given a book with `details: { key: '/works/OL893414W', authors: ['Frank Herbert'], year: 1965, coverId: 11481354 }`,
  when `detailsOf(book)`, then it returns an equal object (a new one; fields other than these four are not returned).
- AC2 Given a book with no `details`, or `details` that is `null`, a string, a number or an array, or whose `key` is
  missing, not a string, or doesn't match the whole of `^/works/OL\d+W$` (such as `.evil.com/works/OL1W`,
  `/works/OL1W/x`, `/works/OL1W\n`), when `detailsOf(book)`, then it returns `null`.
- AC3 Given details with `year: '1965'` and `coverId: 0`, when `detailsOf(book)`, then it returns `key` and `authors`
  with no `year` and no `coverId` property. `year` is kept only as an integer from 1 to 9999, `coverId` only as a
  positive integer. When `authors` is missing or not an array, `authors` is `[]`.
- AC4 Given 14 author entries among which are empty strings, non-strings and names over 200 characters, when
  `detailsOf(book)`, then those are dropped first and the first 10 of the rest are kept, in order. A name of exactly
  200 characters is kept.
- AC5 Given a list of three books, when `setDetails(list, id, details)` with valid details, then only that book gains
  `details` equal to `detailsOf({ details })`, and its `id`, `title`, `read` and `rating` are unchanged; when
  `setDetails(list, id, null)`, then that book has no `details` property at all (`'details' in book` is false).
- AC6 Given an unknown id, or non-null details for which `detailsOf({ details })` returns `null` (including
  `undefined`), when `setDetails`, then the same list comes back unchanged.
- AC7 Given a book with malformed `details` (such as `{ key: 'x' }`), when `toggleRead` or `setRating` runs on it, then
  the stored `details` value comes through untouched.
- AC8 Given `coverUrl(11481354)`, then it returns `https://covers.openlibrary.org/b/id/11481354-M.jpg?default=false`;
  given anything but a positive integer (`0`, `-1`, `1.5`, `'11481354'`, `null`, `NaN`), then `null`.
- AC9 Given `workUrl('/works/OL893414W')`, then it returns `https://openlibrary.org/works/OL893414W`; given any value
  that is not a whole work key (another string, a non-string), then `null`.
- AC10 Given `detailsLine(details)`, then it joins the authors part and the year with " · ": up to two authors are
  listed ("Frank Herbert", "Ann VanderMeer, Jeff VanderMeer"); three or more list the first two and "and <n> more"
  ("Ann VanderMeer, Jeff VanderMeer and 1 more"; "Ursula K. Le Guin, Brian Attebery and 3 more · 2016"); a missing part
  is left out with its separator ("1965"); with neither, or given `null`, it returns `''`.

## Code map
- `src/list.js` – the reading list's plain functions; gains the five details functions next to `ratingOf`/`setRating`.
- `src/list.test.js` – `node:test` tests for `src/list.js`; gains the cases below.
- `docs/product/architecture.md` – AD-2, the rule these functions implement (read only).

## Tasks
- [x] 1 `src/list.js` – add and export `detailsOf(book)`, `setDetails(list, id, details)`, `coverUrl(coverId)`,
  `workUrl(key)` and `detailsLine(details)` as AD-2 and AC1–AC10 say; `detailsOf` builds a fresh object from the four
  known fields only; `setDetails` follows `setRating`'s shape (unknown id or rejected value → same list) – one rule for
  every reader of details.
- [x] 2 `src/list.test.js` – a test per QA matrix row marked `unit`, named by its row id – proves the rule.

## QA matrix
- [ ] H1 Valid details (AC1) → `detailsOf` returns an equal, new object (check: unit)
- [ ] H2 `setDetails` with valid details on the middle of three books → only that book gains them; `id`, `title`, `read`, `rating` unchanged; other books are the same objects (check: unit)
- [ ] H3 `setDetails(list, id, null)` → that book has no `details` key; title, read and rating kept (FR-7) (check: unit)
- [ ] H4 `coverUrl(11481354)` and `workUrl('/works/OL893414W')` → the exact addresses in AC8 and AC9 (check: unit)
- [ ] H5 `detailsLine` with one, two, three and five authors, with and without a year → the AC10 strings (check: unit)
- [ ] W1 n/a: no callers or sessions; plain functions on local data
- [ ] F1 No `details`, `null`, a string, a number, an array → `detailsOf` returns `null` (check: unit)
- [ ] F2 `key` missing, a number, `'x'`, `'.evil.com/works/OL1W'`, `'/works/OL1W/x'`, `'https://evil.com/works/OL1W'`, `'/works/OL1W\n'`, `'/works/OLW'`, `'/books/OL1M'` → `null` (check: unit)
- [ ] F3 `year: '1965'`, `0`, `10000`, `1965.5`; `coverId: 0`, `-3`, `'1'`, `1.5`, `NaN` → those fields absent, `key` and `authors` kept (check: unit)
- [ ] F4 `authors` missing, a string, or an object → `authors: []` (check: unit)
- [ ] F5 Extra fields in stored details (`coverUrl: 'https://evil.com/x.jpg'`, `__proto__`-style keys) → not returned by `detailsOf` nor stored by `setDetails` (NFR-4) (check: unit)
- [ ] F6 `setDetails` with an unknown id, with `{ key: 'x' }`, with `undefined` → the same list (`===`) (check: unit)
- [ ] F7 `coverUrl` / `workUrl` given non-matching values (AC8, AC9 lists) → `null` (check: unit)
- [ ] E1 14 authors with `''`, `42`, `null` and a 201-character name among them → bad ones dropped, then the first 10 kept in order; a 200-character name kept (check: unit)
- [ ] E2 `authors: []` and no year → `detailsLine` returns `''`; year only → `'1965'`; `detailsLine(null)` → `''` (check: unit)
- [ ] E3 `year: 1` and `9999`, `coverId: 1` → kept (check: unit)
- [ ] E4 Malformed stored `details` (`{ key: 'x' }`) → `toggleRead`, `setRating` and `detailsOf` leave the stored value as it was, same reference (NFR-2) (check: unit)
- [ ] E5 A book saved before BOOK (no `details`) → `toggleRead`, `setRating`, `byRating`, `byStatus`, `leftToRead` behave as before; no `details` key appears (check: unit)
- [ ] I1 `setDetails` twice on one book, then `null` twice → second call gives an equal result; the input list and its books are never mutated (check: unit)
- [ ] A1 An author named `<b>Frank</b>` or `<img src=x onerror=alert(1)>` → `detailsLine` returns it verbatim as text, not escaped or stripped (BOOK-03 sets it with `textContent`) (check: unit)
- [ ] P1 `setDetails` on a 1,000-book list → finishes in well under 50 ms, one pass over the list (check: unit)

## Verification
- `npm run check` → every file parses and the page's imports exist
- `npm run test:web` → all tests pass, the new rows among them
- `npm test` → all tests pass

## Assumptions
- Author names are checked as AD-2 states them (a string of 1 to 200 characters) and not trimmed, so a name of spaces
  is kept: AD-2 names no trimming, and Open Library sends trimmed names.
- A missing or non-array `authors` reads as `[]` rather than making the details invalid: AD-2 requires only `key`, and
  the issue's AC3 returns "the `key` and `authors`" whatever else is bad.
- `detailsLine` takes details as `detailsOf` returns them (or `null`), and is not itself a validator.
- `docs/product/architecture.md` AD-2 names the import story "BOOK-05", while the epic's stories table has it as
  BOOK-06 ("Import keeps book details", #35). That doesn't change this story; the import is left to #35.

## Review log

### Round 1 · 2026-12-10
Reviewers: builder: solo
Findings:
- N1 [nit] No test covers `setDetails` with valid details on a book whose stored details are malformed. The code replaces them with the clean value, the same path as H2. (src/list.test.js) → posted
Fixed: the Builder patched its own findings before opening the PR

### Round 2 · 2026-12-10
Reviewers: blind, edge cases, verification gap, acceptance, dependency-free
Findings:
- N1 [nit] No test sends a 1-character author name through detailsOf or setDetails. Every kept name in E1 has 2 or more characters, so changing `a.length >= 1` to `>= 2` would still pass. Add 'X' to the E1 list and its expected output. (src/list.test.js (E1); src/list.js:145) → posted
- D1 [deferred] importBooks builds a fresh book and drops `details`, so an export and import round trip loses them. The spec's Boundaries leave the import to BOOK-06. (src/list.js:89) → logged as DW-1
Fixed: nothing

## Run result

Score: 22 / 22 passed
PR: #37
Evidence: .factory/evidence/30/evidence.json
Fix rounds: 0
