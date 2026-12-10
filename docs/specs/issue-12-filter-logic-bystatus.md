---
format: factory/spec@1
issue: '#12'
title: 'Filter logic: byStatus'
impact: low
impact_reason: 'It adds one pure function to `src/list.js`. Nothing calls it yet, and it does not touch stored data, the page or any of the high-impact areas.'
status: done
baseline: '89b3b78'
review_round: 0
updated: 2026-12-10
---
# Filter logic: byStatus (#12)

## Why
The read filter (#11, brief `docs/ideas/read-filter.md`) needs one tested rule for which books show under All, To read and Read. Without it, the page story (#13) would put that rule in `index.html`, where it has no unit tests.

## What changes
`src/list.js` gains `byStatus(list, filter)`. With `'unread'` it returns books that are not `read === true`. With `'read'` it returns books where `read === true`. Any other filter returns every book. Unit tests in `src/list.test.js` cover it. #13 connects it to the page.

## Boundaries
- Always: a book counts as read only when `read === true`. A missing `read`, `"yes"`, `1` or `null` counts as unread. This is the same rule `leftToRead` uses.
- Always: the function is pure. It never mutates the input list or its books, and it always returns a new array, even for All or an empty list.
- Always: the books keep their added order and come back as the same objects. They are not copied or changed.
- Always: only the exact strings `'unread'` and `'read'` filter. Every other value, such as `'all'`, `undefined`, `null`, `''`, `'garbage'`, `'Read'` or a non-string, returns every book.
- Always: no dependencies.
- Never: sort inside `byStatus`. Sorting is `byRating`'s job, and the page filters first, then sorts (brief, Risks).
- Never: read or write localStorage, or validate the stored `filter` key. That belongs to the page story (#13).
- Never: touch `index.html` or the existing functions in `src/list.js`.

## Acceptance criteria
- AC1 Given books read, unread, read, unread, when `byStatus(list, 'unread')`, then only the two unread books come back, in added order.
- AC2 Given the same list, when `byStatus(list, 'read')`, then only the two read books come back, in added order.
- AC3 Given any list, when `byStatus(list, 'all')` or the filter is unknown (`undefined`, `'garbage'`), then every book comes back, in added order.
- AC4 Given a stored book with no `read` field, or with `read: "yes"`, when `byStatus(list, 'unread')`, then it is included. With `'read'`, it is not.
- AC5 Given any list, when `byStatus` is called, then the input list and its books are not changed.
- AC6 Given an empty list, when `byStatus` is called with any filter, then it returns an empty list.

## Code map
- `src/list.js`: pure list helpers. It gains `byStatus`.
- `src/list.test.js`: unit tests for the helpers. It gains a `byStatus` block.

## Tasks
- [x] 1 `src/list.js`: export `byStatus(list, filter)`. For `'unread'` it returns a new array of the books where `read !== true`. For `'read'` it returns a new array of the books where `read === true`. For anything else it returns a shallow copy of `list`. Add a one-line comment on the read rule, like the existing helpers have. This is the single source of truth for AC1–AC6.
- [x] 2 `src/list.test.js`: import `byStatus` and add one test for each H, F, E, I and P row below. Name each test by its row id, as the existing tests are named. This proves the contract without a browser.

## QA matrix
- [ ] H1 `byStatus` on books read (0), unread (1), read (2), unread (3) with `'unread'` → ids 1, 3, in that order (check: unit)
- [ ] H2 The same list with `'read'` → ids 0, 2, in that order (check: unit)
- [ ] H3 The same list with `'all'` → ids 0, 1, 2, 3 (check: unit)
- [ ] W1 n/a: pure function. The app has one local user and no accounts or roles.
- [ ] F1 Unknown filters `undefined`, `null`, `''`, `'garbage'`, `'Read'`, `'UNREAD'`, `1` and `{}` → every book, in added order (check: unit)
- [ ] F2 A book with no `read` field, and books with `read` set to `"yes"`, `1`, `null` or `"true"` → each is in `'unread'` and not in `'read'` (check: unit)
- [ ] F3 A missing filter argument (`byStatus(list)`) → every book (check: unit)
- [ ] E1 `[]` with `'unread'`, `'read'`, `'all'` and `'garbage'` → `[]` each time, and a new array that is not the input (check: unit)
- [ ] E2 Every book is read: `'unread'` → `[]`, and `'read'` → every book (check: unit)
- [ ] E3 No book is read: `'read'` → `[]`, and `'unread'` → every book (check: unit)
- [ ] E4 A one-book list → the same book object (`===`) when it matches, and `[]` when it does not (check: unit)
- [ ] E5 For every filter, the result is a new array (`!==` input), and each returned book is the same object as in the input (check: unit)
- [ ] I1 After a call with each filter, the input deep-equals a `structuredClone` taken before, and calling twice gives deep-equal results (check: unit)
- [ ] A1 n/a: no UI in this slice. The switch's group name, radios and keyboard use belong to #13.
- [ ] A2 n/a for locale: there is no copy in this slice. The empty-view messages belong to #13.
- [ ] P1 `byStatus` on 1,000 books, one in four read, with `'unread'` → 750 books in added order, in under 50 ms (check: unit)

## Verification
- `npm test` → all unit tests pass, the existing ones and the new `byStatus` tests included.
- `npm run e2e` → the existing `status-line.spec.js` still passes. The page is untouched, so this only guards against regressions.

## Assumptions
- `'all'` and unknown filters return a new array (a shallow copy), not the input itself. This matches `byRating`, which always returns a new array, and the brief's rule that the function "does not change the input". The page can then sort the result in place safely. The planner made this choice.
- Filter values are case-sensitive: `'Read'` counts as unknown and shows everything. The brief stores the exact strings `"unread"` and `"read"`, and treats any other value as All.
- The returned books are the same objects as in the input, not copies. The page needs their ids and fields as they are, and copying would cost more for no gain.
