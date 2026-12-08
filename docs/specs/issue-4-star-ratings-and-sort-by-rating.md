# Star ratings and sort by rating (#4)

Impact: high. It writes a new `rating` field into the saved `books` data and adds a new localStorage key, `sortByRating`. Both are data writes. The change only adds data: old saves load unchanged and nothing is deleted.

## Why
The list remembers what I want to read and what I have read, but not what I thought of each book. Once the list grows, I cannot see my favourites at a glance.

## What changes
Each book gets an optional whole-number `rating` from 1 to 5. Five star buttons on each row set it, and clicking the current star again clears it. A remembered "Sort by rating" checkbox above the list shows the highest-rated books first and unrated books last. Ties keep the order they were added in. The rules live in tested pure functions in `src/list.js`, and `index.html` only wires them to the page.

Built as the three sub-issues, in order: #5 logic → #6 stars → #7 sort toggle (see Slices).

## Boundaries
- Always: books saved before this change load and show as unrated. A missing `rating` means unrated.
- Always: any stored `rating` that is not a whole number from 1 to 5 (such as `7`, `0`, `2.5`, `"3"` or `null`) counts as unrated. It shows no filled stars and sorts last. It never throws.
- Always: sorting is for display only. The stored `books` array keeps added order. Turning sort off shows added order again.
- Always: `sortByRating` is `"1"` when on and absent when off. Any other value means off.
- Always: rating and sort rules live in `src/list.js` with unit tests. `index.html` only calls them.
- Always: no dependencies (`@playwright/test` stays the only dev dependency).
- Never: half stars, reviews, notes, other sort keys (title, date), filters, sync. The brief rules these out.
- Never: rewrite or "fix" stored bad ratings when the page loads. Leave the data alone until the user rates that book.
- Never: change `leftToRead` or the status line. It counts all books, whatever the sort.

## Acceptance criteria
Logic (#5)
- AC1 Given a list, when `setRating(list, id, 4)`, then that book has `rating: 4` and the others are unchanged. The input list is not mutated.
- AC2 Given a book rated 4, when `setRating(list, id, null)`, then the book has no `rating` key.
- AC3 Given a value outside 1–5 or not a whole number (`0`, `6`, `2.5`, `"3"`, `NaN`), when `setRating` is called, then the list is unchanged.
- AC4 Given books rated 3, unrated, 5, 3, when `byRating(list)`, then the order is 5, 3, 3 (in added order), then unrated. The input list is not changed.
- AC5 Given a stored book with `rating: 7` or `"3"`, when `byRating` or `ratingOf` is called, then it counts as unrated.

Stars (#6)
- AC6 Given a book, when I click its 4th star, then 4 stars show filled and the rating survives a reload.
- AC7 Given a book rated 4, when I click the 4th star again, then the rating clears. Clicking a different star sets that value instead.
- AC8 Given a screen reader, when I reach a star, then it reads "Rate <title> <n> stars" and whether it is pressed (`aria-pressed`). Only the star equal to the rating is pressed.
- AC9 Given a phone width (320–390px), then the stars wrap under the title instead of squeezing it.

Sort (#7)
- AC10 Given rated and unrated books, when I turn on "Sort by rating", then the list shows highest first, unrated last, and ties in added order.
- AC11 Given the toggle is on, when I reload, then it is still on and the list is still sorted.
- AC12 Given the toggle is on, when I turn it off, then the list returns to added order and `sortByRating` is removed from localStorage.
- AC13 Given the toggle is on, when I change a rating, add a book, tick a book or remove a book, then the list re-sorts at once.
- AC14 Given an empty list, then the toggle still shows and nothing else changes.

## Code map
- `src/list.js` – pure list helpers. It gains `ratingOf`, `setRating` and `byRating`.
- `src/list.test.js` – unit tests for the helpers.
- `index.html` – the page. It gains the star buttons on each row, the sort checkbox, the reading and writing of `sortByRating`, and the CSS for wrapping on phones.
- `e2e/ratings.spec.js` – new Playwright tests for the stars and the sort toggle.

## Tasks
- [x] 1 `src/list.js` – export `ratingOf(book)`. It returns the rating when it is an integer from 1 to 5, and `null` otherwise. Export `setRating(list, id, value)`. It sets `rating` to `value` when `value` is valid, removes the `rating` key when `value` is `null`, and returns the same list unchanged for any other value. Export `byRating(list)`. It returns a new array sorted by `ratingOf`, highest first, with `null` last, and it keeps added order for ties. Use a stable sort or an index tiebreak. – One tested source of truth for AC1–AC5.
- [x] 2 `src/list.test.js` – add unit tests for AC1–AC5 and the F, E and P unit rows below. – Proves the logic without a browser.
- [x] 3 `index.html` + `e2e/ratings.spec.js` – in `render()`, add five `<button type="button">` stars after the title on each row. Give each one `aria-label="Rate <title> <n> stars"` and `aria-pressed`, filled up to `ratingOf(b)`. On click, call `setRating(list, id, ratingOf(b) === n ? null : n)` and save. Let the row wrap on narrow screens so the title keeps its own line. Add e2e tests for AC6–AC9. – Delivers #6.
- [x] 4 `index.html` + `e2e/ratings.spec.js` – add a labelled "Sort by rating" checkbox between the status line and the list. Read it from `localStorage.sortByRating === '1'`. When it is on, set the key to `"1"`; when it is off, remove the key. In `render()`, show `byRating(list)` when it is on and `list` when it is off. Never save the sorted order into `books`. Add e2e tests for AC10–AC14. – Delivers #7.
- [x] 5 `index.html` – after `render()` rebuilds the rows, return focus to the control that had it, found by its `aria-label`, if that control still exists. – Keyboard users keep their place when they rate, and when sorting moves the row (A1).

## Slices
1. #5 Rating and sort logic: tasks 1–2. Depends on nothing.
2. #6 Star buttons on each book: tasks 3 and 5. Depends on #5.
3. #7 Sort by rating toggle: task 4. Depends on #5 and #6. Both edit `index.html`, so building them in order avoids merge conflicts.

## QA matrix
- [ ] H1 `setRating(list, id, 4)` → that book has `rating: 4`, the others are unchanged, and the input is not mutated (check: unit)
- [ ] H2 `setRating(list, id, null)` on a book rated 4 → the `rating` key is gone (check: unit)
- [ ] H3 `byRating` on books rated 3, unrated, 5, 3 → order 5, 3a, 3b, unrated, and the input order is unchanged (check: unit)
- [ ] H4 Click the 4th star of "Dune" → 4 stars filled, star 4 `aria-pressed="true"`, and still the same after a reload (check: e2e)
- [ ] H5 Click the 4th star again → no stars filled, and the stored book has no `rating` (check: e2e)
- [ ] H6 Rated 4, click star 2 → rating 2 (check: e2e)
- [ ] H7 Turn on "Sort by rating" with mixed ratings → highest first, unrated last, ties in added order (check: e2e)
- [ ] H8 Sort on, reload → the checkbox is still checked and the list is still sorted (check: e2e)
- [ ] H9 Sort on, then off → added order again, and `sortByRating` is absent from localStorage (check: e2e)
- [ ] H10 Sort on, change a rating → the row moves to its new place at once (check: e2e)
- [ ] W1 n/a: there are no accounts or roles. The app is local and has one user.
- [ ] F1 `setRating` with `0`, `6`, `2.5`, `"3"`, `NaN` or `undefined` → the same list comes back unchanged (check: unit)
- [ ] F2 `setRating` with an id that does not exist → the list is unchanged (check: unit)
- [ ] F3 `ratingOf` and `byRating` on stored ratings of `7`, `0`, `"3"`, `2.5` and `null` → treated as unrated and sorted last (check: unit)
- [ ] F4 Seed localStorage with a book with `rating: 7` and another with `rating: "3"` → the page loads with no error, both show 0 filled stars, and clicking star 3 on the `"3"` book sets the number `3` (check: e2e)
- [ ] F5 Old saved books with no `rating` field → they load, show as unrated, and are not rewritten on load (check: e2e)
- [ ] F6 `sortByRating` holds a stray value such as `"true"` or `"0"` → treated as off, with no error (check: e2e)
- [ ] E1 Empty list → the toggle shows and can be switched, and the status line stays empty (check: e2e)
- [ ] E2 One book, sort on → it shows, and its stars work (check: e2e)
- [ ] E3 All books unrated, sort on → added order (check: unit)
- [ ] E4 All books rated the same → added order (check: unit)
- [ ] E5 Sort on, add a new book → it appears at the bottom with the unrated books (check: e2e)
- [ ] E6 Sort on, tick or remove a book → the list stays sorted and the status line is unchanged in meaning (check: e2e)
- [ ] E7 A read (struck-through) book can be rated, and its stars are not struck through or hidden (check: e2e)
- [ ] E8 320px wide with a long title (80+ characters) → the title wraps on its own line, the stars sit underneath, Remove stays reachable, and nothing scrolls sideways (check: screenshot)
- [ ] E9 Desktop width → the row reads checkbox · title · stars · Remove on one line for a short title (check: screenshot)
- [ ] I1 Double-click a star → it sets and then clears, which is the defined toggle and not a bug. The stored value matches the stars shown (check: e2e)
- [ ] I2 Click stars on several books quickly → every stored rating matches its stars after a reload (check: e2e)
- [ ] I3 Two tabs: rate in one, reload the other → the other tab shows the new rating. There is no live sync today, so last write wins, as with read and remove now (check: manual)
- [ ] A1 Keyboard: Tab reaches each star, and Enter or Space rates. Focus stays on the same star after the re-render, even when sorting moves the row (check: e2e)
- [ ] A2 Each star's accessible name is "Rate <title> <n> stars", e.g. "Rate Dune 1 stars" … "Rate Dune 5 stars", with `aria-pressed` true only on the current rating (check: a11y)
- [ ] A3 The "Sort by rating" checkbox has an accessible label and checked state (check: a11y)
- [ ] A4 Filled and empty stars differ in more than colour (e.g. ★ against ☆), with a 3:1 contrast ratio against the row background (check: a11y)
- [ ] A5 n/a for locale: the app is English-only, and the brief gives the exact copy.
- [ ] P1 `byRating` on 1,000 books → correct and stable, under 50 ms (check: unit)
- [ ] P2 1,000 books with 5,000 star buttons, sort on → rating and toggling show no visible lag (check: manual)

## Verification
- `npm test` → all unit tests pass, the new `ratingOf`, `setRating` and `byRating` tests included.
- `npm run e2e` → all Playwright tests pass, the old `status-line.spec.js` and the new `ratings.spec.js` included.
- `PORT=5190 npm run dev`, then open http://localhost:5190 → rate, clear, sort and reload by hand. Check at 320px. Never use port 5173.

## Assumptions
- The star label copy is exactly "Rate <title> <n> stars" for every n, including "1 stars", as the brief and #6 give it. There is no special singular.
- Clearing by clicking the same star happens in the page, which passes `null`. `setRating` itself never toggles. This keeps the #5 contract as written.
- The sort checkbox sits between the status line and the list ("above the list").
- Focus returns to the pressed control after a re-render. The brief does not mention it, but without it, keyboard users lose their place on every rating. The fix covers every row control that `render()` rebuilds.
- Bad stored ratings are left as they are until the user rates that book (the brief says "treated as unrated", not "cleaned").
