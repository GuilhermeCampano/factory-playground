---
format: factory/spec@1
code: BOOK-05
issue: '#34'
title: Find details on books without details
epic: BOOK
serves: [FR-6, FR-7, FR-11, NFR-1, NFR-3]
impact: high
impact_reason: Picking a match after Find details writes `details` into the stored list (localStorage `books`), and it adds a new way for the page to send titles to Open Library in production.
status: verifying
baseline: '29bd97b'
review_round: 4
updated: 2026-12-11
---
# Find details on books without details (#34)

## Why
Right now only a book that was just added can get details. Books added before BOOK, books the reader skipped, books
whose lookup failed and books whose details were cleared stay bare for good. FR-6 and FR-7 promise a way back.

## What changes
A row without details (no `details`, or details `detailsOf` rejects) shows a Find details text button under its
title. Pressing it opens BOOK-04's Book matches panel under the Add form for that book, with one search for its
title. The panel remembers whether Add or Find details opened it. That decides where focus goes when it closes and
which empty copy it shows. Clear details now sends focus to the row's Find details button. The new rules (empty copy
by opener, focus target on close) are plain functions in `src/matches.js`, and `index.html` only wires them.

## Boundaries
- Always: one search per Find details press, sending only the title through `searchCatalog` as it is, with the
  default 8 s timeout. At most one panel and one `AbortController`. A result counts only while its controller is still
  the panel's current one (UX-4, UX-5, AD-3). Focus targets after a redraw are found again by the book's id.
- Always: Find details is a text button (DESIGN "Text button", at least 24×24 px, 2 px focus outline), named
  "Find details for <title>", alone on the second line of the title block (DESIGN "Details line").
- Always: a book whose stored details are malformed keeps that stored value byte for byte until the reader picks a
  match. Skip details, Escape, a failed search or a timeout change nothing in storage (NFR-2).
- Always: every e2e test and `node scripts/screens.js` still fail on any request to `openlibrary.org` or
  `covers.openlibrary.org` that no route answers (AD-4).
- Never: a search on page load, on render or on Clear details. No automatic retry, no caching, no editable search
  field (D8). No change to `src/catalog.js`, to `src/list.js`'s stored shape, to the API, to the workflows or to
  `factory.json`. No new dependency.
- Never: change BOOK-04's behaviour after Add (copy "Check the spelling…", focus back to the Add field).

## Acceptance criteria
- AC1 Given a book without `details`, or with details `detailsOf` rejects, then its row shows the title, then under it
  a Find details text button named "Find details for <title>", with no cover box. A book with details shows no Find
  details.
- AC2 Given Find details is pressed, then the panel opens under the Add form with "Matches for “<title>” from Open
  Library" and "Looking up…", exactly one search for that title is sent, the panel is scrolled into view, and focus is
  on its heading.
- AC3 Given matches after Find details, when the reader picks one, then the panel closes, that book's stored `details`
  is what `detailsOf` returns for the match's details, the row shows them, and focus is on that row's View on Open
  Library link after the redraw.
- AC4 Given the panel was opened by Find details, when the reader presses Skip details, or Escape with focus anywhere
  in the panel (its heading included), then the panel closes, its search is aborted, the book is unchanged in storage,
  and focus is on that row's Find details button.
- AC5 Given the search comes back `none` after Find details, then the status line reads "No match for “<title>” in Open
  Library." and only Skip details shows. After Add it still reads BOOK-04's copy.
- AC6 Given `failed` or `timeout` after Find details, then the panel shows the same messages, Try again and Skip
  details as after Add. Try again sends one new search, and the panel keeps its opener (focus and empty copy as for
  Find details).
- AC7 Given a book with details, when the reader presses Clear details, then the row shows Find details, focus is on
  it, and no search is sent. This replaces BOOK-03's focus rule (Read checkbox).
- AC8 Given the panel is open for one book (from Add or from Find details), when the reader presses Find details on
  another row, then the first search is aborted, the panel switches to the second book, the first stays without
  details with its Find details button, and an answer for the first is ignored. Adding a book while a Find-details
  panel is open switches it to the new book as after Add. Removing the panel's book closes it and aborts its search.
- AC9 Given the page loads, with or without stored books (some with malformed details), then no request goes to
  `openlibrary.org` until the reader adds a book or presses Find details or Try again.
- AC10 Given a keyboard alone, then Tab reaches Find details in the row's order (Read, Find details, five stars,
  Remove), Enter on it opens the panel with focus on the heading, and Tab from the heading reaches the matches, Try
  again and Skip details in order.

## Code map
- `src/matches.js`: `panelState` gains the opener (`'add'` or `'find'`) for the `none` copy. A new function says
  where focus goes when the panel closes (`add` field, the row's `view` link or its `find` button), given the opener
  and whether a match was picked. A new function gives the Find details name.
- `src/matches.test.js`: unit tests for the above.
- `index.html`: the Find details button in rows without details. The heading can take focus (`tabindex="-1"`). The
  panel state gains its opener, and opening from a row scrolls and focuses the heading. Closing and the pick put
  focus where `src/matches.js` says, after the redraw. Clear details focuses Find details (replacing
  `focusReadOf`). The double-click guard also covers Find details and Clear details.
- `src/list.js`, `src/catalog.js`: used as they are (`detailsOf`, `setDetails`, `searchCatalog`).
- `e2e/find-details.spec.js` (new): the browser tests for this story, using `e2e/openlibrary.js`'s `search` fixture
  and the existing `e2e/fixtures/`.
- `e2e/book-details-row.spec.js`: BOOK-03's H3, E8 and A2 now expect focus on Find details, and any check of a row
  without details allows its Find details button.

## Tasks
- [x] 1 `src/matches.js`, `src/matches.test.js`: add the opener to `panelState` ("No match for “<title>” in Open
  Library." for `find`, BOOK-04's copy for `add` and by default). Add the close-focus rule and the Find details name,
  with tests. This keeps the rules out of `index.html` (and adds no more untested logic there than wiring).
- [x] 2 `index.html`: draw Find details under the title of each row `detailsOf` rejects, styled as the existing text
  buttons. On press, open the panel for that book with opener `find`: abort any earlier search, scroll the panel into
  view, and focus the heading. Keep the opener through Try again. On pick, Skip details and Escape, close the panel and
  move focus by the close-focus rule, looking up the target by book id after `render()`. Clear details focuses the
  row's Find details. Set `pressedAt` on Find details and Clear details presses, so a double-click's second click
  cannot press the control that takes their place. This builds AC1 to AC10.
- [x] 3 `e2e/book-details-row.spec.js`: update H3, E8 and A2 to the new focus target and the plain row's Find
  details. This keeps BOOK-03's tests in line with EXPERIENCE (the issue replaces that rule).
- [x] 4 `e2e/find-details.spec.js`: cover the QA matrix's e2e rows, with held routes for late answers and Playwright's
  clock for the timeout. This proves the ACs in a real browser.

## QA matrix
- [ ] H1 Seed Gilead (no details) and Dune (with details) → Gilead's row has "Find details for Gilead" under the title and no `.cover`; Dune's has none (check: e2e)
- [ ] H2 Search held; press Find details on Gilead → panel shows "Matches for “Gilead” from Open Library" and "Looking up…"; one request with `title=Gilead`; the heading is focused and the panel is in the viewport (check: e2e)
- [ ] H3 Answer `search-dune.json` for Find details on a bare Dune, pick the first → panel gone; stored Dune `details` equals `{ key: '/works/OL893414W', authors: ['Frank Herbert'], year: 1965, coverId: 11481354 }`, read state and rating unchanged; "View Dune on Open Library" focused (check: e2e)
- [ ] H4 Find details, then Skip details while loading; again, then Escape on the heading; again, then Escape on a match → each time the panel closes, the request is aborted, storage unchanged, "Find details for <title>" focused (check: e2e)
- [ ] H5 `{ docs: [] }` after Find details on "Dnue" → "No match for “Dnue” in Open Library.", Skip details only; after Add, BOOK-04's spelling copy still shows (check: e2e)
- [ ] H6 Clear details on Dune → row shows "Find details for Dune", which is focused; no search request (check: e2e)
- [ ] H7 `panelState` `none` copy for `find` and `add` (and default), the close-focus rule for every opener × picked/not, and the Find details name (check: unit)
- [ ] W1 n/a: no accounts or roles; the list lives in this browser
- [ ] F1 500 after Find details → "Couldn't reach Open Library.", Try again, Skip details; Try again sends one search; then Skip details → focus on the row's Find details (opener kept) (check: e2e)
- [ ] F2 Search never answered, clock forwarded 8 s after Find details → "Open Library took too long to answer." with Try again and Skip details; the book unchanged in storage (check: e2e)
- [ ] F3 A book with malformed details (`details: { key: 'x', coverId: 'http://evil' }`) → Find details shows; Skip details leaves its stored value byte for byte; a pick replaces it with the clean details (check: e2e)
- [ ] F4 A title with markup `<img src=x onerror=window.__x=1>` → Find details's name and the panel heading show it as text, no element created, `window.__x` undefined; the search URL holds only the title, fields and limit (check: e2e)
- [ ] E1 Page load with stored books, some bare, some malformed → no request to `openlibrary.org` (covers aside) until Find details is pressed (check: e2e)
- [ ] E2 Two books titled "Dune", both bare; Find details on the second, pick → only the second gets details, and focus is on the second row's View link (check: e2e)
- [ ] E3 Sort by rating on → Find details on a lower row picks onto the right book; focus lands on that book's View link in its sorted place (check: e2e)
- [ ] E4 Find details pressed on the book whose panel is already open (from Add) → the earlier search is aborted, one new search starts, and the opener is now Find details (Skip → focus on its Find details) (check: e2e)
- [ ] E5 320 px with a 200-character bare title → Find details wraps under the title and nothing scrolls sideways; at 390 px Find details sits under the title, not on the stars' line (check: e2e)
- [ ] I1 Panel held for Gilead via Find details; press Find details on Emma → Gilead's request aborted, panel shows Emma; release Gilead's answer → nothing changes, Gilead has no `details` and keeps Find details (check: e2e)
- [ ] I2 Panel from Find details; add "Dune" → panel switches to Dune as after Add, and Skip details then focuses the Add field (check: e2e)
- [ ] I3 Remove the book whose Find-details panel is open → panel closes, request aborted; rating or ticking another book leaves the panel as it is (check: e2e)
- [ ] I4 Pick, Skip and Escape after Find details, then a held answer released → page and `localStorage.books` unchanged by it (check: e2e)
- [ ] I5 Double-click Find details → one search request; double-click Clear details → details cleared once and no search request (check: e2e)
- [ ] I6 Reload while a Find-details search is loading → panel closed, the book still bare with Find details, no search on load (check: e2e)
- [ ] A1 Keyboard only: Tab order Read, Find details, five stars, Remove on a bare row; Enter on Find details → heading focused; Tab → the matches in order, then Skip details; Enter picks → View link focused (check: e2e)
- [ ] A2 Find details is at least 24×24 px and shows the 2 px focus outline; its accessible name contains its visible text "Find details" (check: e2e)
- [ ] A3 With VoiceOver, pressing Find details reads the panel heading, then "Looking up…" and the result once; after a pick the View link is announced (check: manual)
- [ ] P1 A list of 300 bare books draws with a Find details on each, and pressing Find details on the last opens the panel with "Looking up…" (check: e2e)

## Verification
- `npm run check` → every file parses and the page's imports exist
- `npm run test:web` → all `src/` tests pass, `src/matches.test.js` included
- `npm run e2e` → every spec passes, BOOK-03's and BOOK-04's included, with no unrouted Open Library request
- `node scripts/screens.js` → the seeded Gilead row now shows Find details; no unrouted request (no search on load)

## Deferred items
- DW-1 importBooks builds a fresh book and drops `details`: left, it is BOOK-06's job (#35), and this story uses
  `src/list.js` without changing it.
- DW-2 P1's wall-clock draw budgets in the row tests may flake on CI: left, this story only changes the focus checks
  in that file, not P1.
- DW-3 the same P1 flake risk after round 3: left, as DW-2.
- DW-4 "View Dune on Open Library" does not contain the visible "View on Open Library": left, it waits on the owner's
  wording. This story only moves focus to that link and keeps its name.
- DW-5 holding Enter on Try again can auto-repeat onto Skip details: left, the owner has not chosen between a guard and
  accepting it, and this story does not change Try again.
- DW-6 matchName reads `match.title` unguarded: left, `searchCatalog` drops title-less docs, and this story does not
  change match names.
- DW-7 the panel's stale-answer and open/close logic sits in index.html: left, moving the controller out is a refactor
  beyond this story. The new rules this story adds (empty copy by opener, focus on close) go in `src/matches.js` with
  unit tests.

## Assumptions
- Pressing Find details on the book whose panel is already open restarts its search as a fresh Find details: one new
  search, with the opener now Find details. FR-6 and NFR-1 make every Find details press one search, and nothing says
  otherwise for the same book.
- Removing the book whose panel was opened by Find details closes the panel, and focus is left as BOOK-04 leaves it
  after a Remove. EXPERIENCE names no focus target for a removed book.
- After Try again, the panel keeps its opener, so the "in Open Library." copy and the close focus still follow Find
  details. EXPERIENCE ties both to how the panel was opened, not to the last button pressed.
- The double-click guard covers Find details and Clear details as well. Without it, the second click of a double-click
  on Clear details lands on the Find details that takes its place and sends a search the reader did not ask for (UX-7).
- The hand-off screenshots change only where the seeded bare Gilead row gains Find details. `scripts/screens.js` needs
  no search route, since nothing searches on load.

## Review log

### Round 1 · 2026-12-11
Reviewers: builder: solo
Findings:
- D1 [deferred] I wrote and committed the new and changed e2e tests (find-details.spec.js, and the BOOK-03 and BOOK-02 updates) without running them, because the build skill forbids running e2e. Selectors, timing and layout checks such as E5 and I4's innerHTML comparison could still fail in a real browser. (e2e/find-details.spec.js) → logged as DW-8
- N1 [nit] If the View link or Find details can't be found after a close (which should not happen while removing the book closes the panel), focus goes to the Add field. That fallback is not tested. (index.html focusAfterClose) → posted
- N2 [nit] When the heading takes focus from code, it shows the browser's default focus style, not the DESIGN 2 px outline. The heading is not a control, so no rule asks for that outline. (index.html #matches-heading) → posted
Fixed: the Builder patched its own findings before opening the PR

### Round 2 · 2026-12-11
Reviewers: blind, edge cases, verification gap, acceptance, dependency-free
Findings:
- N1 [nit] The Clear details half of I5 would still pass if the double-click guard were removed from clear.onclick. dblclick() sends both clicks at Clear details's old coordinates, and after the redraw Find details is at the left of the title block, so the second click probably misses it. Fix: click Clear details, dispatch a click with detail:2 on that book's [data-control=find] button, and assert no search request. (e2e/find-details.spec.js:645) → posted
- N2 [nit] A bare row now has a two-line title block but only li.has-details has align-items:flex-start. Bare rows centre their checkbox, stars and Remove against the taller block, while rows with details top-align. Cosmetic. Fix: top-align rows whose title block has two lines, bare rows included. (index.html:18) → posted
- D1 [deferred] Holding Enter on Skip details, a match or Clear details sends the key repeat to the new focus target (Find details or the View link). That reopens the panel and sends a second search, or opens the link in a new tab. Same class as DW-5, but reachable from more controls. Not run in a browser. (index.html:dismiss/focusAfterClose and clear.onclick) → logged as DW-9
- P1 [pre-existing] The click guard drops only the second click of a burst, so a triple-click on Find details sends a second search. The guard design predates this change (pick and Try again have the same limit). (index.html:268-275) → logged as DW-10
Fixed: nothing

### Round 3 · 2026-12-11
Reviewers: ci
Findings:
- C1 [blocker] CI check `factory` failed (https://github.com/GuilhermeCampano/factory-playground/actions/runs/48772775002/job/149940895499): read its log (`gh run view --log-failed` or the job's page), fix the cause, and run it locally first. → fixed
Fixed: C1 is fixed and pushed to PR #44; `scripts/factory.sh validate` now passes locally ("28 files, all right"). The `factory` check failed because three deferred-work files had a `where` value that is not a single `file:line`. The schema requires `^[^\s:]+:\d+$`. I pointed each one at a single line: - `docs/deferred/DW-8.md`: `e2e/find-details.spec.js` became `e2e/find-details.spec.js:272`. - `docs/deferred/DW-9.md`: `index.html:dismiss/focusAfterClose and clear.onclick` became `index.html:289`, where `dismiss` starts. - `docs/deferred/DW-10.md`: `index.html:268-275` became `index.html:267`, the `pressedAt` click guard. I didn't download the CI log, because GitHub said the run was still in progress. I found the cause by running the same `scripts/factory.sh validate` step locally. No app code changed. Verify: - `npm run check`: passes (28 files, all right). - `npm run test:web`: 131 of 131 pass. - `npm run test:api`: not run, since nothing under `api/` changed.

### Round 4 · 2026-12-11
Reviewers: solo
Findings:
- none
Fixed: nothing

## Run result

Score: 25 / 25 passed
PR: #44
Evidence: .factory/evidence/34/evidence.json
Fix rounds: 0
