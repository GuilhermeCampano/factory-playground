---
format: factory/spec@1
issue: '#7'
title: Sort by rating toggle
impact: high
impact_reason: 'It adds a new stored key, `sortByRating`, in localStorage, which is a data write. It also must never write the sorted order back into the stored `books` list.'
status: done
baseline: 'd4eb88e'
review_round: 0
updated: 2026-12-10
---
# Sort by rating toggle (#7)

## Why
Since #6, books can be rated, but the list only shows them in the order they were added. Favourites get lost in a long list. This is story 3 of the star-rating brief (`docs/ideas/star-rating.md`): a "Sort by rating" checkbox that shows the best books first and is remembered.

## What changes
`index.html` gets a "Sort by rating" checkbox between the status line and the list. When it is on, `render()` draws `byRating(list)` (from #5) instead of `list`. The stored `books` array always stays in added order. The choice is saved under `sortByRating` (`"1"` when on, key removed when off) and read back on load. A new Playwright file, `e2e/sort-by-rating.spec.js`, proves it in a browser.

## Boundaries
- Always: sorting is view-only. The in-memory `list` and the stored `books` stay in added order. Turning the toggle on or off never writes `books`, and adding, ticking, rating or removing a book saves `list`, never the sorted view.
- Always: the toggle is on only when `localStorage.sortByRating === "1"`. A missing key or any other value (`"true"`, `"0"`, `""`, `"on"`) reads as off and does not break the page. Turning it on stores `"1"`. Turning it off removes the key.
- Always: the order rule is `byRating`'s: highest first, unrated last (including bad stored ratings such as `7` or `"3"`), and ties in added order. The page does not sort by any rule of its own.
- Always: every row control acts on its own book by id, whatever position the row is drawn at. This covers the checkbox, the stars and Remove.
- Always: the toggle shows even when the list is empty. The status line keeps counting every book, as today.
- Always: work out the drawn list in one place (`view = sorted ? byRating(list) : list`), so the filter story (#13) can put `byStatus` in front of it ("filter first, then sort", per `docs/ideas/read-filter.md`).
- Always: `e2e/status-line.spec.js` and `e2e/star-rating.spec.js` keep passing unchanged.
- Never: change `src/list.js`. `byRating` from #5 is complete.
- Never: build the read filter (#13), other sort orders (title, date), a sort direction switch, or cross-tab sync.
- Never: add a runtime dependency.

## Acceptance criteria
- AC1 Given rated and unrated books, when I turn on "Sort by rating", then the list shows the highest rating first, unrated books last, and ties in added order.
- AC2 Given the toggle is on, when I reload, then it is still checked and the list is still sorted.
- AC3 Given the toggle is on, when I turn it off, then the list returns to added order and `sortByRating` is no longer stored.
- AC4 Given the toggle is on, when I change a rating (set or clear), then the list re-sorts at once. If I used the keyboard, focus stays on the star I pressed, in its row's new position.
- AC5 Given any toggle state, when I turn it on or off, then the stored `books` value is unchanged byte for byte.
- AC6 Given a keyboard or screen reader user, then the toggle is a native checkbox named "Sort by rating", reachable by Tab and switched with Space.

## Code map
- `index.html`: the page. `render()` builds the rows from `list`, and `save()` writes `books`. It gains the toggle, its stored state, and the sorted view in `render()`.
- `src/list.js`: `byRating` from #5, used as it is (read only).
- `e2e/sort-by-rating.spec.js`: new browser tests for this story.
- `e2e/star-rating.spec.js`, `e2e/status-line.spec.js`: existing tests that must keep passing. Their `seed`, `star`, `row` and `stored` helpers are the pattern to copy.

## Tasks
- [x] 1 `index.html`: import `byRating`. Add a controls row between `#left` and `#books` holding `<label><input type="checkbox" id="sort"> Sort by rating</label>`. On load, check it when `localStorage.getItem('sortByRating') === '1'`. On change, store `"1"` or remove the key, then `render()` without calling `save()`. In `render()`, draw rows from `view = sorted ? byRating(list) : list`. Keep `save()` writing `list`. The existing star focus restore already finds the star by book id and n, so make sure it still runs after the re-sort. Covers AC1 to AC6.
- [x] 2 `index.html` (CSS): style the controls row so it sits above the list with a gap, wraps on narrow screens (#13 will add its switch to the same row), and shows a visible focus ring on the checkbox. Keep the label clear of the `li span` rules. Covers E6 and A2.
- [x] 3 `e2e/sort-by-rating.spec.js`: add one Playwright test per `e2e` row below, named by row id, as in the existing spec files. This proves the story in a real browser.

## QA matrix
Seed for H rows: Dune (3), Emma (unrated), Fiasco (5), Gilead (3), stored in that order.
- [ ] H1 Turn on "Sort by rating" → rows read Fiasco, Dune, Gilead, Emma; `localStorage.sortByRating === "1"`; stored `books` are still Dune, Emma, Fiasco, Gilead (check: e2e)
- [ ] H2 Toggle on, reload → the checkbox is still checked and the order is still Fiasco, Dune, Gilead, Emma (check: e2e)
- [ ] H3 Toggle on, turn it off → rows read Dune, Emma, Fiasco, Gilead; `sortByRating` key is absent; the order is still added order after a reload (check: e2e)
- [ ] H4 Toggle on, rate Emma 4 → Fiasco, Emma, Dune, Gilead. Then clear Fiasco's 5 → Emma, Dune, Gilead, Fiasco (check: e2e)
- [ ] H5 Toggle off (default, first visit) → the checkbox is unchecked and rows are in added order, as before this change (check: e2e)
- [ ] W1 n/a: one local user. There is no sign-in, role or session.
- [ ] F1 Stored `sortByRating` of `"true"`, `"0"`, `""`, `"on"` → the page loads with no `pageerror`, the checkbox is unchecked and rows are in added order (check: e2e)
- [ ] F2 Toggle on with stored ratings `7`, `"3"`, `2.5` and a valid `2` → the `2` comes first, the bad ones follow in added order, their stored values are left as they were, and there are no errors (check: e2e)
- [ ] F3 Turn the toggle on, then off → the raw `localStorage.books` string is identical before and after each switch (check: e2e)
- [ ] F4 No `books` key but `sortByRating` is `"1"` → the checkbox is checked, the list is empty, no errors (check: e2e)
- [ ] E1 Empty list → the toggle shows and can be switched on and off, nothing else appears, no errors (check: e2e)
- [ ] E2 One book, rated or not, toggle on → that one row shows (check: e2e)
- [ ] E3 Toggle on, all books unrated or all rated the same → added order (check: e2e)
- [ ] E4 Toggle on, add a new book → it shows last (unrated) and is stored at the end of `books` (check: e2e)
- [ ] E5 Toggle on, tick "Read Fiasco" (drawn first) and remove Gilead (drawn third) → Fiasco becomes read, Gilead is gone, no other book changes, the order stays sorted, and the status line counts correctly (check: e2e)
- [ ] E6 Viewport 320px → the toggle and its label are visible, and the page has no sideways scroll (`scrollWidth <= clientWidth`) (check: e2e; screenshot at 375px and 1280px)
- [ ] E7 Two books with the same title and different ratings, toggle on → each row's stars and checkbox act on their own book (check: e2e)
- [ ] I1 Click the toggle three times quickly → it ends on, the list is sorted, and the stored key is `"1"`. The state shown always matches the stored state (check: e2e)
- [ ] I2 Toggle on, focus Emma's 4th star by keyboard and press Enter → Emma moves to second, and focus is on Emma's 4th star in its new row (check: e2e)
- [ ] I3 n/a: two tabs. There is no cross-tab sync (out of scope in the brief), so each tab keeps its own toggle until reload. No back-button state, because it is a single page.
- [ ] A1 Keyboard only: Tab reaches the checkbox before the first row, its accessible name is "Sort by rating", and Space switches it with focus staying on it (check: e2e)
- [ ] A2 The checkbox shows a visible focus ring, and the label text has at least 4.5:1 contrast against the page background (check: screenshot)
- [ ] A3 n/a for locale: the app is English-only. Long titles in sorted rows are covered by #6's tests.
- [ ] P1 500 stored books with mixed ratings → turning the toggle on shows the sorted list within 500 ms. With it on, rating the last-drawn book re-sorts within 500 ms (check: e2e)

## Verification
- `npm test` → all unit tests pass. They are unchanged, since `src/list.js` is not touched.
- `npm run e2e` → `status-line.spec.js`, `star-rating.spec.js` and the new `sort-by-rating.spec.js` all pass.
- `PORT=5190 npm run dev`, then open `http://localhost:5190` at 375px and 1280px wide → screenshots for E6 and A2.

## Assumptions
- The toggle sits between the status line and the list, in a row the read filter (#13) will join. `docs/ideas/read-filter.md` names this spot.
- The label is exactly "Sort by rating", taken from the issue and the brief.
- When a rating changes with the toggle on, focus follows the star to its row's new position. The issue does not say this, but otherwise keyboard users lose their place. Nothing is announced about the move. The pressed state of the star is what a screen reader reads.
- Turning the toggle on or off does not move focus or scroll the page.
