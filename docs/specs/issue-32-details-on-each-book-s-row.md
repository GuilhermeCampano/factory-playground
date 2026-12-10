---
format: factory/spec@1
code: BOOK-03
issue: '#32'
title: Details on each book's row
epic: BOOK
serves: [FR-7, FR-8, FR-9, NFR-2, NFR-4]
impact: high
impact_reason: Clear details writes the stored `books` in localStorage, and the rows load images from a third-party origin (Open Library covers)
status: done
baseline: 'bbbb8dd'
review_round: 4
updated: 2026-12-10
---
# Details on each book's row (#32)

## Why
A book with details (BOOK-01's `details: { key, authors, year, coverId }`) still shows only its title, so a reader
cannot tell two "Dune"s apart or recognise the list at a glance. Nothing on the page draws details yet, and nothing
lets a reader remove wrong ones (FR-7, FR-8, FR-9).

## What changes
`index.html`'s `render()` draws, for each book whose `detailsOf(book)` is not `null`, a 40×60 cover (or a placeholder
box), the details line under the title, and a second line with View on Open Library and Clear details, all built
from the functions BOOK-01 already ships in `src/list.js`. The browser tests and the hand-off screenshots answer every
Open Library cover request from fixtures in `e2e/` (AD-4).

## Boundaries
- Always: every title and author is set with `textContent`; the cover's address comes only from `coverUrl(coverId)` and
  the link only from `workUrl(key)`, both of the details `detailsOf` returns, never from the stored value directly
  (AD-2, NFR-4).
- Always: loading the page never writes `books`; a book with no or malformed `details` keeps its stored value byte for
  byte until the reader changes that book (NFR-2). Toggling read, rating and removing keep a book's `details` as stored.
- Always: the cover's 40×60 box is in the markup before the image arrives (`width`/`height` set, placeholder colour
  behind it), so nothing moves when it loads; a failed load swaps in the placeholder box, never a broken-image icon
  (UX-1). The cover is `alt=""` and `loading="lazy"` (UX-2, DESIGN Cover).
- Always: Clear details is on the details' own line under the title, never next to Remove (UX-8). The title stays the
  loudest text; the details line is Small (13/18) and Muted (#6b675f) (UX-3). Only the title is struck through on a
  read book, not the details line or its buttons.
- Always: View on Open Library is an `<a>` with `target="_blank"` and `rel="noopener noreferrer"`.
- Always: the existing e2e specs keep passing unchanged in what they assert (they select the title with
  `#books li span`; the new markup must not add a `span` before the title in rows without details).
- Never: Find details, the matches panel, or any request to `openlibrary.org/search.json` (BOOK-04, BOOK-05). A row
  without details looks exactly as today: no cover box, no second line.
- Never: a confirm or undo for Clear details (EXPERIENCE Feedback); any change to `src/list.js`'s rules, the API, CI
  workflows or `factory.json`.
- Never: a test or the screenshot script that lets a request reach `openlibrary.org` or `covers.openlibrary.org`.

## Acceptance criteria
- AC1 Given stored books with details, when the page loads, then each such row shows, in order, its read checkbox, a
  40×60 cover from `coverUrl(details.coverId)`, a title block (the title, `detailsLine(details)` under it, then View on
  Open Library to `workUrl(details.key)` opening in a new tab and Clear details on a line of their own), the stars and
  Remove.
- AC2 Given a book whose details have no `coverId`, or whose cover image fails to load (a `404`), then a 40×60
  placeholder box (#e7e3da, 6 px radius) shows in its place and no broken image is ever drawn.
- AC3 Given books saved before this epic (no `details`) or with malformed `details` (`{ key: 'x' }`, a string, an
  array, `null`), when the page loads, then they show as before, with no cover box and no details line, and their
  stored value is not changed.
- AC4 Given a book with details whose `detailsLine` is empty (no authors, no year), then the details line is left out
  and the row still shows the cover and View on Open Library and Clear details under the title.
- AC5 Given a book with details, when the reader presses Clear details, then the stored book loses its `details` key,
  keeps its `id`, title, read state and rating, the row shows as a row without details, and focus moves to that row's
  read checkbox after the redraw (found by the book's id).
- AC6 Given a title or author containing `<b>` or `<img src=x onerror=…>`, then it shows as plain text and no element
  is created from it.
- AC7 Given a screen reader, then the cover has `alt=""`, and View on Open Library and Clear details are named
  "View <title> on Open Library" and "Clear details for <title>"; each is at least 24×24 px and shows the Focus outline.
- AC8 Given a 390 px window, then the stars sit on their own line, the details line wraps under the title, and nothing
  scrolls sideways at 320 px; given a cover still loading, then its 40×60 box is already there and the row doesn't
  move when it arrives.
- AC9 Given the browser tests, then every request to `covers.openlibrary.org` is answered by a route from fixtures in
  `e2e/`, and a test fails if any request to `openlibrary.org` or `covers.openlibrary.org` is not answered by a route
  (AD-4).
- AC10 Given `node scripts/screens.js`, then the phone and desktop screenshots show a list seeded with books with and
  without details (one with a cover, one with no `coverId`, one without details), with covers answered from the same
  fixtures, and no request reaches Open Library (AD-4).

## Code map
- `index.html` – `render()` draws each row; gains the cover, the title block, the details line and its two text
  buttons, their CSS, and focus after Clear details
- `src/list.js` – read only: `detailsOf`, `setDetails`, `coverUrl`, `workUrl`, `detailsLine` (BOOK-01)
- `e2e/openlibrary.js` – new: a Playwright `test` with an automatic fixture that routes both Open Library origins from
  fixtures and fails the test on any unrouted request; also used by `scripts/screens.js`
- `e2e/fixtures/` – new: cover images for the fixture cover ids (plain-text SVG is enough) and the seeded books
- `e2e/book-details-row.spec.js` – new: the browser tests for this story
- `e2e/*.spec.js` (existing four) – import `test` and `expect` from `./openlibrary.js` so AD-4 holds for every browser
  test
- `scripts/screens.js` – seeds the list and routes covers before each screenshot

## Tasks
- [x] 1 `index.html` – import `detailsOf`, `setDetails`, `coverUrl`, `workUrl`, `detailsLine`; in `render()`, for a
  book with `detailsOf(b)`, add the cover (an `<img>` with `width=40 height=60 alt="" loading="lazy"`, or the
  placeholder box when `coverUrl` is `null`; on `error`, replace it with the placeholder) and wrap the title in a title
  block with the details line (`textContent`, left out when empty) and a line holding the View on Open Library link
  and the Clear details text button with their names; leave rows without details as they are – the row view (AC1–AC4,
  AC6, AC7)
- [x] 2 `index.html` – Clear details runs `setDetails(list, b.id, null)`, saves, and after the redraw focuses the read
  checkbox of the book with that id (mark the checkbox with `data-book`); keep the star focus rule working – AC5
- [x] 3 `index.html` – CSS from DESIGN: `.cover` 40×60, 6 px radius, `flex: none`, background #e7e3da; title block
  `flex: 1; min-width: 0; overflow-wrap: anywhere`; details line 13/18 #6b675f; text buttons (no border or background,
  underlined, 13 px, Ink, min 24×24, Focus outline) with a 16 px gap that wrap; the read strike-through on the title
  only; under 480 px the stars stay on their own line and Remove follows the title block – AC7, AC8
- [x] 4 `e2e/openlibrary.js`, `e2e/fixtures/` – an exported `routeOpenLibrary(page)` that answers
  `https://covers.openlibrary.org/b/id/<id>-M.jpg?default=false` with the fixture image for known ids and `404` for
  others, records any other request to either origin and aborts it, plus a `test` extended with an automatic fixture
  that calls it and fails the test if anything was recorded; export the seeded books (with cover, without `coverId`,
  without details) – AC9, AC10
- [x] 5 `e2e/*.spec.js` (existing) – import `test` and `expect` from `./openlibrary.js` instead of `@playwright/test`;
  nothing else changes – AC9
- [x] 6 `e2e/book-details-row.spec.js` – the QA matrix's `e2e` rows – AC1–AC9
- [x] 7 `scripts/screens.js` – before each screenshot, call `routeOpenLibrary(page)`, seed `books` with the fixture
  list, reload, wait for the covers to load, then shoot; fail if a request to Open Library went unrouted – AC10

## QA matrix
- [ ] H1 Seeded Dune with details `{ key: '/works/OL893414W', authors: ['Frank Herbert'], year: 1965, coverId: 11481354 }` → row order checkbox, cover (`src` exactly `https://covers.openlibrary.org/b/id/11481354-M.jpg?default=false`, 40×60), "Dune", "Frank Herbert · 1965", View on Open Library, Clear details, stars, Remove (check: e2e)
- [ ] H2 View on Open Library → `href` `https://openlibrary.org/works/OL893414W`, `target="_blank"`, `rel` holds `noopener` and `noreferrer` (check: e2e)
- [ ] H3 Press Clear details on Dune (read, rated 4) → stored Dune is `{ id, title, read: true, rating: 4 }` with no `details` key, its row has no cover or details line, and Read Dune is focused (check: e2e)
- [ ] H4 Clear details on one of two books with details → the other's stored `details` and row are unchanged (check: e2e)
- [ ] H5 Screenshots from `node scripts/screens.js` → phone and desktop show a book with a cover, one with the placeholder and one without details; the routed request log holds only fixture cover requests (check: screenshot)
- [ ] W1 n/a: no accounts or roles; the list lives in this browser
- [ ] F1 Details without `coverId` → 40×60 placeholder box, no `<img>` in the row (check: e2e)
- [ ] F2 Cover answered `404` → placeholder box in the same 40×60 place, no `<img>` left whose `naturalWidth` is 0, no page error (check: e2e)
- [ ] F3 Stored `details` of `{ key: 'x' }`, `'x'`, `[]`, `null`, `{ key: '.evil.com/works/OL1W' }` → rows show title, stars and Remove as before, no cover box or details line, and after load `localStorage.books` is byte for byte what was seeded (check: e2e)
- [ ] F4 Details with `coverId: 'https://evil.com/x.jpg'` and an extra `coverUrl` field → placeholder box, no request to any origin but the page's own (check: e2e)
- [ ] F5 Title `<img src=x onerror=window.__x=1>` and author `<b>Frank</b>` → both shown as literal text, no `img` or `b` created from them, `window.__x` undefined, and the button names read "View <img src=x onerror=window.__x=1> on Open Library" (check: e2e)
- [ ] F6 A test page that requests `https://openlibrary.org/search.json` or an unknown Open Library address → the guard records it and fails that test (check: manual)
- [ ] E1 Details with `authors: []` and no year → no details line, cover and the two buttons still shown (check: e2e)
- [ ] E2 Five authors and a year → "Ursula K. Le Guin, Brian Attebery and 3 more · 2016" (check: e2e)
- [ ] E3 Year only → "1965"; one author only → "Frank Herbert" (check: e2e)
- [ ] E4 390 px, a book with details → stars on their own line below the title block, View on Open Library and Clear details below the details line, Clear details not on Remove's line (check: e2e)
- [ ] E5 320 px, a 200-character title and a 200-character author with details → wraps in the row, `scrollWidth <= clientWidth` (check: e2e)
- [ ] E6 Cover answer held back by the route, then released → the cover box is 40×60 before and after, and the title's position does not change (check: e2e)
- [ ] E7 A read book with details → title struck through, details line and buttons not struck through (check: e2e)
- [ ] E8 Two books titled "Dune", one with details → each row's buttons act on their own book only (check: e2e)
- [ ] E9 Sort by rating on → rows with details keep their cover and details in sorted order (check: e2e)
- [ ] I1 Clear details, then reload → the book stays without details (check: e2e)
- [ ] I2 Toggle read, rate, then reload on a book with malformed `details` → the stored `details` value is unchanged (check: e2e)
- [ ] I3 Clear details pressed twice fast (second press on the redrawn row) → no error; the book is cleared once and keeps its other fields (check: e2e)
- [ ] A1 Cover `alt=""`; link named "View Dune on Open Library", button named "Clear details for Dune" (check: e2e)
- [ ] A2 Keyboard: Tab from Read Dune reaches View on Open Library, Clear details, the five stars, then Remove; Enter on Clear details clears and focus lands on Read Dune (check: e2e)
- [ ] A3 View on Open Library and Clear details are each at least 24×24 px and show the 2 px Focus outline when focused by keyboard (check: e2e)
- [ ] A4 Details line colour #6b675f on white meets 4.5:1 at 13 px (check: manual)
- [ ] P1 300 stored books with details → page draws within 1 s of load, covers `loading="lazy"`, and rating the last book still shows within 500 ms (check: e2e)

## Verification
- `npm run check` → every file parses and the page's imports exist
- `npm run test:web` → all unit tests pass (no `src/` change expected)
- `npm run e2e` → every browser test passes, the new spec included, with no unrouted Open Library request
- `node scripts/screens.js` → writes `docs/screens/phone.png` and `desktop.png` showing the seeded rows with covers

## Deferred items
- DW-1 importBooks drops `details`, so an export and import round trip loses them: left, BOOK-06 (#35) settles it and this story touches no import code

## Assumptions
- The browser guard of AD-4 applies to every e2e spec, so the existing four switch their import to `e2e/openlibrary.js`
  (a one-line change each); the issue only names covers, but AD-4 asks for both origins.
- Cover fixtures are plain-text SVG served with `image/svg+xml`, so the repo gains no binary test file; an `<img>`
  renders them like a JPEG.
- The screenshots now start from a seeded list instead of an empty one (AC10); later stories inherit that seed.
- A book with details whose details line is empty still shows its cover and buttons (AC4): the issue doesn't name it,
  and hiding the buttons would leave no way to clear such details.

## Review log

### Round 1 · 2026-12-10
Reviewers: builder: solo
Findings:
- N1 [nit] E4 'Clear details not on Remove's line' is read as: rows with details are top-aligned, Remove sits on the title's line, and Clear details starts below Remove's midline. The test asserts exactly that. (e2e/book-details-row.spec.js E4; index.html li.has-details) → posted
- N2 [nit] F4 'no request to any origin but the page's own' is read as: every request must go to localhost. The API on 5191 is a second origin that the version footer already calls. (e2e/book-details-row.spec.js F4) → posted
- D1 [deferred] P1's 1 s draw budget for 300 rows and 500 ms for rating the last one are wall-clock timings, so the test may flake on a slow CI runner. (e2e/book-details-row.spec.js P1) → logged as DW-2
Fixed: the Builder patched its own findings before opening the PR

### Round 2 · 2026-12-10
Reviewers: blind, edge cases, verification gap, acceptance, dependency-free
Findings:
- N1 [nit] The guard that fails a test on an unrouted Open Library request has no automated check (spec F6 is manual). Deleting the teardown expect or narrowing isOpenLibrary would pass every test. Add a small spec that requests an unknown address and asserts it lands in log.unrouted. (e2e/openlibrary.js:16) → posted
- N2 [nit] I3 clicks the same detached button twice in one evaluate, not the second press on a redrawn row as the spec describes. It proves the handler is idempotent only. (e2e/book-details-row.spec.js:296) → posted
- N3 [nit] The screenshot waitForFunction passes vacuously if a cover 404s and is swapped for the placeholder. The script also imports the test-runner module just to reach the routing helper. (scripts/screens.js:38) → posted
Fixed: nothing

### Round 3 · 2026-12-10
Reviewers: verifier
Findings:
- none
Fixed: This message listed no items, so I treated it as the retry of V1, the P1 timing flake that the last run left unfixed. The fix is pushed to PR #41 (commit d668d5b). The new timing has not been run in a browser yet. **What changed in P1 (`e2e/book-details-row.spec.js`):** - **Draw:** the 1 s check now uses the page's own `performance.now()`, which counts from the start of the navigation. A `waitForFunction` polls on each animation frame and reads the clock as soon as there are 300 rows. - **Rating:** the 500 ms check now runs in one `page.evaluate`. It clicks the "Rate Book 299 4 stars" button and reads the time around the click. `render()` redraws during the click, so the redrawn star must already show `aria-pressed="true"`. The test runner's round trips under a parallel run no longer count toward either budget. The budgets themselves (1 s and 500 ms) are unchanged, and a closing Playwright check still confirms the star shows as pressed. **Verify:** - `npm run check`: passed (24 files, all right). - `npm run test:web`: 116 passed, 0 failed. - `npm run test:api`: not run, because nothing under `api/` changed. - `npm run e2e`: not run, as the build skill leaves browser tests to the Verifier.

### Round 4 · 2026-12-10
Reviewers: blind, edge cases, verification gap, acceptance, dependency-free
Findings:
- D1 [deferred] P1's 1 s draw budget for 300 rows and 500 ms for rating the last one are wall-clock timings, so the test may flake on a slow CI runner (existing DW-2; round 3 moved the clock into the page but did not remove the flake risk). (e2e/book-details-row.spec.js:561) → logged as DW-3
- D2 [deferred] The accessible name 'View Dune on Open Library' does not contain the visible text 'View on Open Library' (WCAG 2.5.3 Label in Name). The spec dictates these names (AC7/A1), so changing it means editing the spec. (index.html:133) → logged as DW-4
Fixed: nothing

## Run result

Score: 27 / 27 passed
PR: #41
Evidence: .factory/evidence/32/evidence.json
Fix rounds: 2
