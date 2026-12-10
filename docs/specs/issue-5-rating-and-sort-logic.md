---
format: factory/spec@1
issue: '#5'
title: Rating and sort logic
impact: high
impact_reason: 'It sets the rules for the `rating` field that #6 will save into the stored `books` data (a data write). This slice adds only pure functions: it writes nothing to storage and changes nothing on the page.'
status: done
baseline: 'bdaec41'
review_round: 0
updated: 2026-12-10
---
# Rating and sort logic (#5)

## Why
Star ratings (#4) need one tested place that says what a valid rating is, how to set or clear one, and how the list sorts by it. Without that, the star buttons (#6) and the sort toggle (#7) would each put their own rules in `index.html`.

## What changes
`src/list.js` gains three pure functions: `ratingOf(book)`, `setRating(list, id, value)` and `byRating(list)`. Unit tests in `src/list.test.js` cover them. Nothing calls them yet. #6 and #7 will connect them to the page.

## Boundaries
- Always: a valid rating is a whole number from 1 to 5 of type `number`. Every other value, whether missing, `null`, `0`, `6`, `7`, `2.5`, `"3"`, `NaN` or `true`, counts as unrated.
- Always: the functions are pure. They never mutate the input list or its books, and they return a new array whenever something changes.
- Always: sorting is stable. Books with the same rating keep their added order, and unrated books go last in added order.
- Always: no dependencies.
- Never: toggle inside `setRating`. Clicking the same star to clear it is the page's job (#6), which passes `null`.
- Never: rewrite or "fix" bad stored ratings in `ratingOf` or `byRating`. They only read.
- Never: touch `index.html`, `leftToRead`, `addBook`, `toggleRead` or `removeBook`. `addBook` keeps creating books with no `rating` key.

## Acceptance criteria
- AC1 Given a list, when `setRating(list, id, 4)`, then that book has `rating: 4` and the others are unchanged. The input list is not mutated.
- AC2 Given a book rated 4, when `setRating(list, id, null)`, then that book has no `rating` key at all, not even `rating: undefined`.
- AC3 Given a value outside 1–5 or not a whole number, when `setRating` is called, then the same list comes back unchanged.
- AC4 Given books rated 3, unrated, 5, 3, when `byRating(list)`, then the order is 5, 3, 3 (in added order), then unrated. The input list is not changed.
- AC5 Given a stored book with `rating: 7` or `"3"`, when `byRating` or `ratingOf` is called, then it counts as unrated.

## Code map
- `src/list.js` – pure list helpers. It gains `ratingOf`, `setRating` and `byRating`.
- `src/list.test.js` – unit tests for the helpers.

## Tasks
- [x] 1 `src/list.js` – export `ratingOf(book)`. It returns `book.rating` when that is an integer from 1 to 5 (`Number.isInteger` and in range), and `null` otherwise. Export `setRating(list, id, value)`. When `value` is a valid rating, it returns a new list with that book's `rating` set. When `value` is `null`, it returns a new list with that book's `rating` key removed. For any other value it returns `list` itself. Export `byRating(list)`. It returns a new array sorted by `ratingOf`, highest first and `null` last, with ties kept in input order. – One source of truth for AC1–AC5.
- [x] 2 `src/list.test.js` – add unit tests for each H, F, E and P row below, named by row id like the existing tests. – Proves the contract without a browser.

## QA matrix
- [ ] H1 `setRating(list, id, 4)` → that book has `rating: 4`, the other books are deep-equal to before, and the input list and its books are not mutated (check: unit)
- [ ] H2 `setRating(list, id, null)` on a book rated 4 → `'rating' in book` is false, and the other fields are kept (check: unit)
- [ ] H3 `byRating` on books rated 3 (a), unrated, 5, 3 (b) → order 5, 3a, 3b, unrated, and the input array order is unchanged (check: unit)
- [ ] H4 `setRating` with each of 1, 2, 3, 4 and 5 → stored exactly as that number (check: unit)
- [ ] W1 n/a: pure functions. The app has one local user and no accounts or roles.
- [ ] F1 `setRating` with `0`, `6`, `-1`, `2.5`, `"3"`, `NaN`, `Infinity`, `true` or `undefined` → returns the same list (`===`), unchanged (check: unit)
- [ ] F2 `setRating` with an id that is not in the list → no book changes (check: unit)
- [ ] F3 `ratingOf` on books with `rating` of `7`, `0`, `"3"`, `2.5`, `null`, `true`, or no `rating` key → `null` for each, and a valid `3` gives `3` (check: unit)
- [ ] F4 `byRating` on books with stored ratings of `7` and `"3"` mixed with a valid `2` → the `2` comes first, and the two bad ones follow in added order as unrated (check: unit)
- [ ] F5 `byRating` does not change bad stored values: the book with `rating: 7` still has `rating: 7` afterwards (check: unit)
- [ ] E1 `byRating([])` → `[]`, a new array (check: unit)
- [ ] E2 One book, rated or not → a one-item list with the same book (check: unit)
- [ ] E3 All books unrated → added order (check: unit)
- [ ] E4 All books rated the same → added order (check: unit)
- [ ] E5 `setRating(list, id, null)` on a book that is already unrated → that book still has no `rating`, and nothing else changes (check: unit)
- [ ] E6 A read book can be rated: `setRating` keeps `read: true` and the title (check: unit)
- [ ] E7 `setRating` replaces a bad stored rating: a book with `rating: "3"` set to `3` stores the number `3` (check: unit)
- [ ] I1 Rate the same book again: `setRating` to 4 and then to 2 → `rating: 2`. Two calls in a row with 4 → still `rating: 4`, so the result does not depend on how often it is called (check: unit)
- [ ] A1 n/a: no UI in this slice. The star labels and keyboard handling are #6's.
- [ ] A2 n/a for locale: there is no copy in this slice.
- [ ] P1 `byRating` on 1,000 books with mixed and bad ratings → correct, stable order, in under 50 ms (check: unit)

## Verification
- `npm test` → all unit tests pass, the existing ones and the new `ratingOf`, `setRating` and `byRating` tests included.
- `npm run e2e` → the existing `status-line.spec.js` still passes. The page is untouched, so this only guards against regressions.

## Assumptions
- `ratingOf` is exported as well as the two functions the issue names. #6 needs it to fill the stars, and the approved #4 spec names it. It is a small helper, so the planner chose it.
- "List unchanged" for a bad value means `setRating` returns the same array (`===`). That makes a no-op cheap for the page to detect.
- Only `null` clears a rating. `undefined` counts as an invalid value and leaves the list unchanged, so a missing argument can never clear a rating by accident.
- A valid rating must be of type `number`. The string `"3"` is rejected by `setRating` and read as unrated by `ratingOf`, as the brief says.
