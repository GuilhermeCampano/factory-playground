---
format: factory/spec@1
code: BOOK-04
issue: '#33'
title: Matches panel on Add
epic: BOOK
serves: [FR-1, FR-2, FR-3, FR-4, FR-5, FR-11, NFR-1, NFR-3]
impact: high
impact_reason: Picking a match writes `details` into the stored list (localStorage `books`), and the page starts calling Open Library in production.
status: done
baseline: 'cc46041'
review_round: 2
updated: 2026-12-11
---
# Matches panel on Add (#33)

## Why
Rows can show details (BOOK-03) and `searchCatalog` can find them (BOOK-02), but nothing lets a reader get details for
a book yet. This story adds the reader's one way in: after Add, pick the right Open Library match or skip, and the list
never waits for the catalog.

## What changes
Add still adds and saves at once. Then the page opens the Book matches panel under the Add form for the new book and
runs one `searchCatalog` for its title. The panel shows the loading, matches, none, failed or timed-out state (copy as
in EXPERIENCE "Book matches"). Picking a match stores its details with `setDetails`. The panel's text and the match
names come from plain functions in a new `src/matches.js`, and `index.html` only wires them to the page. Browser tests
answer `search.json` from fixtures in `e2e/`.

## Boundaries
- Always: the book is added and saved before any search starts, and whatever the catalog answers. Exactly one search
  per add or Try again press, sending only the title (`searchCatalog`'s URL), with the default 8 s timeout. At most
  one panel and one `AbortController`. A result is applied only if its controller is still the panel's current one.
  Titles and authors are set with `textContent`. Covers come from `coverUrl`, with `alt=""` and the placeholder on a
  missing or failed cover (UX-1, UX-2), at 32×48.
- Always: the panel heading names Open Library in every state (UX-6). The status line is `aria-live="polite"`. The
  panel is a region labelled by its heading. Every control is at least 24×24 px. Try again and Skip details are text
  buttons (DESIGN "Text button").
- Always: every e2e test still fails if any request to `openlibrary.org` or `covers.openlibrary.org` goes unanswered by
  a route (AD-4).
- Never: Find details on rows, or the "in Open Library." empty copy (BOOK-05). No automatic retry, no caching, no
  search while typing, no editable search field (D8). No change to `src/catalog.js`'s contract, to `src/list.js`'s
  stored shape, to the API, or to the workflows. No new dependency.
- Never: persisting the panel. A reload closes it, and the book stays without details.

## Acceptance criteria
- AC1 Given the catalog answers slowly, when the reader adds "Dune", then the book is on the list and in
  `localStorage.books` at once, and the panel under the Add form shows "Matches for “Dune” from Open Library" and
  "Looking up…", with Skip details.
- AC2 Given the catalog answers with matches, then up to five show in Open Library's order, each a full-width button
  with a 32×48 cover (or the placeholder), the title and `detailsLine` under it. Each is named "<title>, <detailsLine>",
  and the ", <detailsLine>" part is left out when the line is empty. With exactly five matches, the status line reads
  "Not here? Skip details."; with one to four it is empty.
- AC3 Given matches, when the reader picks one, then the panel closes, that book's stored `details` is what
  `detailsOf` returns for the match's details, its row shows them, and focus is in the Add field.
- AC4 Given the panel is open, when the reader presses Skip details, or Escape with focus anywhere in the panel, then
  the panel closes, its search is aborted, the book keeps just its title, and focus is in the Add field.
- AC5 Given the search comes back `none`, then the status line reads "No match for “<title>”. Check the spelling: remove
  the book and add it again.", and only Skip details shows.
- AC6 Given `failed`, the status line reads "Couldn't reach Open Library."; given `timeout`, "Open Library took too
  long to answer."; both show Try again then Skip details. Try again sends one new search and shows "Looking up…".
- AC7 Given the panel was closed (picked, skipped or Escape) or its search timed out, when the late answer arrives,
  then nothing on the page or in storage changes.
- AC8 Given the panel is open for one book, when the reader adds another, then the first search is aborted, the panel
  switches to the new book, the first book keeps just its title, and an answer for the first is ignored. When the
  reader removes the book whose panel is open, the panel closes and its search is aborted. Removing, rating or
  toggling another book leaves the panel as it is.
- AC9 Given every search is answered with an error, when the reader adds three books, then all three are on the list
  and saved, and the panel shows the failed state for the third.
- AC10 Given the page loads, with or without stored books, then no request goes to `openlibrary.org` until the reader
  adds a book or presses Try again. Adding an empty or blank title opens no panel and sends nothing.
- AC11 Given a keyboard alone, then Tab from Add reaches each match in order, then Try again and Skip details, Enter
  picks, and the status line is an `aria-live="polite"` region.
- AC12 Given a 390 px window, then each match fills the panel's width, and at 320 px nothing scrolls sideways, even
  with a 200-character title.
- AC13 Given the browser tests, then every request to `openlibrary.org/search.json` is answered by a route from
  fixtures in `e2e/`, and a test fails if one is not (AD-4).

## Code map
- `src/matches.js` (new): the panel's words, as plain functions: the heading for a title; the status line, Try again
  flag and matches for a `searchCatalog` result (or loading); and a match's accessible name.
- `src/matches.test.js` (new): `node:test` for the above.
- `index.html`: the panel's markup and styles under the Add form; the panel's state (book id, title, controller);
  wiring Add, Try again, Skip details, Escape, pick and Remove to it; focus to the Add field after it closes.
- `src/catalog.js`, `src/list.js`: used as they are (`searchCatalog`, `addBook`, `setDetails`, `detailsOf`,
  `coverUrl`, `detailsLine`).
- `e2e/openlibrary.js`: lets a test answer `search.json` from a fixture, an error status, or a held answer, while
  anything not answered stays recorded as unrouted and fails the test.
- `e2e/fixtures/`: search answers (`search-dune.json` with more than five docs, including one without authors or year,
  one with a fixture cover id, and one with an unknown cover id; and an empty `docs`).
- `e2e/matches-panel.spec.js` (new): the browser tests for this story.
- `docs/product/EXPERIENCE.md`: the match button's copy line (decision 1).

## Tasks
- [x] 1 `src/matches.js`, `src/matches.test.js`: add the heading, the status and Try-again choice per result
  kind (loading, matches 1–4, matches 5, none, failed, timeout), and the match name, with their tests. This keeps the
  rules out of `index.html`.
- [x] 2 `index.html`: add the panel (region, heading, `aria-live` status, match buttons, text buttons) styled per DESIGN
  "Matches panel". Open it on Add for the new book's id, abort and replace any earlier search, apply only the current
  controller's result, and ignore `aborted`. Close it on pick (`setDetails`, then save), on Skip details, Escape or
  removing its book, and put focus in the Add field. This builds AC1 to AC12.
- [x] 3 `e2e/openlibrary.js`, `e2e/fixtures/`: add the search route helper and the fixtures, keeping the unrouted guard.
  This builds AC13 and lets the other cases be tested without Open Library.
- [x] 4 `e2e/matches-panel.spec.js`: cover the QA matrix's e2e rows. Use a held route released by the test for slow
  and late answers, and Playwright's clock for the 8 s timeout. This proves the ACs in a real browser.
- [x] 5 `docs/product/EXPERIENCE.md`: change the match button copy to "<title>, <details line>" (decision
  1). This keeps the doc and the build in step.

## QA matrix
- [ ] H1 Search held; add "Dune" → row "Dune" shown and in `localStorage.books` before the answer; panel shows "Matches for “Dune” from Open Library", "Looking up…" and Skip details (check: e2e)
- [ ] H2 Answer `search-dune.json` → exactly five match buttons in the fixture's order, the first named "Dune, Frank Herbert · 1965", status "Not here? Skip details." (check: e2e)
- [ ] H3 Pick the first match → panel gone; stored Dune has `details` `{ key: '/works/OL893414W', authors: ['Frank Herbert'], year: 1965, coverId: 11481354 }`; row shows its cover and "Frank Herbert · 1965"; the Add field is focused (check: e2e)
- [ ] H4 Skip details while loading, and Escape on a match → panel gone, Dune stored with no `details`, the Add field focused, the request aborted (check: e2e)
- [ ] H5 Answer `{ docs: [] }` for "Dnue" → "No match for “Dnue”. Check the spelling: remove the book and add it again.", Skip details, no Try again (check: e2e)
- [ ] H6 Answer 500 → "Couldn't reach Open Library.", Try again, Skip details; Try again → exactly one new search request and "Looking up…"; answer matches → matches show (check: e2e)
- [ ] H7 Search never answered, clock forwarded 8 s → "Open Library took too long to answer.", Try again, Skip details (check: e2e)
- [ ] H8 Text for every result kind, the heading, and match names with and without a details line (check: unit)
- [ ] W1 n/a: no accounts or roles; the list lives in this browser
- [ ] F1 Answers 429, a non-JSON body, `{ docs: 'x' }` and an aborted network request → failed state each time, the book still listed and saved (check: e2e)
- [ ] F2 Search for "Dune" answered with a doc whose title is `<img src=x onerror=window.__x=1>` and author `<b>Frank</b>` → literal text in the button and its name, no element created from them, `window.__x` undefined (check: e2e)
- [ ] F3 Every search answered 500, add three books → all three listed and in storage, the panel in failed state for the third (check: e2e)
- [ ] F4 A test whose page sends a search that no route answers → the guard records it and that test fails (check: manual)
- [ ] F5 The search URL is `https://openlibrary.org/search.json?title=<the title>&fields=key,title,author_name,first_publish_year,cover_i&limit=5`, with nothing else about the list in it (check: e2e)
- [ ] E1 Page load with stored books, then typing in Add without submitting → no request to `openlibrary.org` (check: e2e)
- [ ] E2 Submit Add empty or with spaces → no book, no panel, no request (check: e2e)
- [ ] E3 One match without authors or year → its name is just the title, no details line; a match with an unknown cover id or none → the 32×48 placeholder, no broken image (check: e2e)
- [ ] E4 Two matches answered → two buttons, empty status line (check: e2e)
- [ ] E5 390 px → each match button's width equals the panel's content width; 320 px with a 200-character title → `scrollWidth <= clientWidth` on the page (check: e2e)
- [ ] E6 Two books titled "Dune", panel open for the second → picking stores details on the second only (check: e2e)
- [ ] E7 Sort by rating on → the pick lands on the right book, and the panel stays under the Add form (check: e2e)
- [ ] I1 Panel for "Dune" held; add "Gilead" → Dune's request aborted, panel shows Gilead; release Dune's answer → nothing changes, Dune has no `details` (check: e2e)
- [ ] I2 Skip, Escape and pick each, then a held answer released → the page and `localStorage.books` unchanged by it (check: e2e)
- [ ] I3 Timed out at 8 s, then the held answer released → still the timed-out state, no matches drawn (check: e2e)
- [ ] I4 Remove the book whose panel is open → panel closes, request aborted; remove, rate or tick another book → panel unchanged (check: e2e)
- [ ] I5 Reload while loading → panel closed, book listed without details, no new search on load (check: e2e)
- [ ] I6 Try again pressed twice fast → one new request (the button is gone while loading); a match double-clicked → details stored once, no error (check: e2e)
- [ ] A1 Panel is a region named by its heading; status line has `aria-live="polite"`; covers `alt=""` (check: e2e)
- [ ] A2 Keyboard only: Add with Enter, Tab reaches Add, the matches in order, then Skip details (and Try again before Skip details in failed); Enter on a match picks it (check: e2e)
- [ ] A3 Match buttons, Try again and Skip details are each at least 24×24 px and show the 2 px focus outline (check: e2e)
- [ ] A4 Status text #6b675f at 13 px on white meets 4.5:1, and the panel reads correctly with VoiceOver (each state announced once) (check: manual)
- [ ] P1 A search answer of five matches draws within 200 ms of arriving, and the Add field stays usable while a search is out (check: e2e)

## Verification
- `npm run check` → every file parses and the page's imports exist
- `npm run test:web` → all `src/` tests pass, `src/matches.test.js` included
- `npm run e2e` → every spec passes, with no unrouted Open Library request
- `node scripts/screens.js` → screenshots unchanged apart from layout, with no unrouted request (the panel is closed on load)

## Deferred items
- DW-1 importBooks builds a fresh book and drops `details`: left, it is BOOK-06's job (#35, waiting on #17), and
  this story only calls `src/list.js`, without changing it.
- DW-4 the accessible name "View Dune on Open Library" does not contain the visible "View on Open Library": left, it
  waits on the owner's choice of wording, and this story doesn't touch that link.

## Decisions from the owner
- 1 The match button's accessible name is "<title>, <detailsLine>" (for example "Dune, Frank Herbert · 1965"), not
  EXPERIENCE's "<title>, <authors>, <year>", so the name holds the button's visible text (WCAG 2.5.3). Task 5 updates
  EXPERIENCE.md's copy line to match (owner, 2026-12-10: recommended).
- 2 Escape closes the panel only when focus is inside the panel, as EXPERIENCE says, not from the Add field (owner,
  2026-12-10: recommended).

## Assumptions
- The "at a limit" state's "Not here? Skip details." shows when exactly five matches are drawn (EXPERIENCE's "at a
  limit" row and the mockup); the issue doesn't name it, and nothing contradicts it.
- The hand-off screenshots stay as they are: the panel is closed on load, so `scripts/screens.js` needs no search
  route.

## Review log

### Round 1 · 2026-12-11
Reviewers: builder: edge cases, builder: verification gaps
Findings:
- B1 [blocker] The double-click guard let the second mousedown move focus out of the Add field, and it swallowed every multi-click anywhere on the page for 1 s. It now also cancels that mousedown and drops only the one second click. (index.html double-click guard) → fixed
- B2 [blocker] No test checked that focus moves to Skip details when Try again is pressed from the keyboard. A2 now presses Enter on Try again and checks it, and I6 checks the Add field is focused after a double-click on a match. (e2e/matches-panel.spec.js A2, I6) → fixed
- N1 [nit] Holding Enter on Try again can auto-repeat onto Skip details once focus moves there, which closes the panel. (index.html drawPanel/retry) → posted
Fixed: the Builder patched its own findings before opening the PR

### Round 2 · 2026-12-11
Reviewers: blind, edge cases, verification gap, acceptance, structure, dependency-free
Findings:
- N1 [nit] The double-click guard drops only one second click. On a triple-click of Try again, the third click lands on Skip details, which has taken Try again's place, and closes the panel. Fix: keep pressedAt armed until the window ends. (index.html:238-247) → posted
- N2 [nit] LIMIT = 5 is defined in both matches.js and catalog.js. If catalog.js raises its page size alone, panelState's slice cuts the matches and the 'Not here? Skip details.' hint shows at the wrong count. Fix: export it from catalog.js and import it. (src/matches.js:5) → posted
- N3 [nit] The same beforeEach that answers searches with search-empty.json is pasted into four specs. A later spec that adds a book and forgets it fails on the unrouted-request guard. Fix: make an empty answer the default in the search fixture. (e2e/stack.spec.js:3) → posted
- P1 [pre-existing] Holding Enter on Try again can auto-repeat onto Skip details once focus moves there, which closes the panel. This is N1 from round 1, already posted. (index.html:204) → logged as DW-5
- D1 [deferred] matchName reads match.title unguarded. A catalog doc with no title would give an unnamed button. catalog.js builds the matches, so this does not happen today. (src/matches.js:34) → logged as DW-6
- D2 [deferred] The panel's stale-answer and open/close logic sits in index.html and is exercised only by Playwright, not npm test. This is in line with how the repo wires DOM today. (index.html:207-247) → logged as DW-7
Fixed: nothing

## Run result

Score: 31 / 31 passed
PR: #43
Evidence: .factory/evidence/33/evidence.json
Fix rounds: 0
