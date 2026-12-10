---
format: factory/spec@1
issue: '#1'
title: Show how many books are left to read
impact: medium
impact_reason: 'A new line of text users can see; it only reads the list and writes no data.'
status: done
baseline: '5318e74'
review_round: 0
updated: 2026-12-10
---
# Show how many books are left to read (#1)

## Why
The page lists books but never says how much is left. A reader with a long list has to count the unticked boxes themselves.

## What changes
A pure function in `src/list.js` turns the list into a status line: "N of M left to read", "All read", or nothing. `index.html` shows that line above the list and refreshes it on every render, so it follows each add, tick and remove.

## Boundaries
- Always: the text is worked out by a tested function in `src/`. `index.html` only puts it on the page.
- Always: the stored `books` data and its shape stay as they are.
- Always: no dependencies.
- Never: a second render path or a separate counter that could drift from `list`. Derive the line from `list` on each render.
- Never: plurals, translations or a progress bar. The issue does not ask for them.

## Acceptance criteria
- AC1 Given 5 books with 2 read, when the page renders, then "3 of 5 left to read" shows above the list.
- AC2 Given every book is read, when the page renders, then "All read" shows in that spot instead of a count.
- AC3 Given no books, when the page renders, then that spot shows no text and takes no visible space.
- AC4 Given any list, when a book is added, ticked, unticked or removed, then the line updates at once, without a reload.
- AC5 Given the page is reloaded, when it renders from localStorage, then the line matches the stored list.

## Code map
- `src/list.js` – pure list helpers. It gains the status-line function.
- `src/list.test.js` – unit tests for the helpers.
- `index.html` – the page. It gains the status element and updates it in `render()`.

## Tasks
- [x] 1 `src/list.js` – export `leftToRead(list)`. It returns `''` for an empty list, `'All read'` when every book has `read === true`, and `` `${unread} of ${total} left to read` `` otherwise. A book counts as unread unless `read === true`. – Keeps the copy and rules in one tested place.
- [x] 2 `src/list.test.js` – add tests for empty, one unread, one read, mixed, all read, and a book missing `read`. – Proves AC1–AC3 and the bad-data cases.
- [x] 3 `index.html` – add a `<p id="left" aria-live="polite">` between the form and `<ul id="books">`. Set its `textContent` from `leftToRead(list)` inside `render()`. Keep it rendered (never `hidden`) so `aria-live` announces the first line; when the text is empty, it is empty, with no visible space. – Delivers AC1–AC5 on the page.

## QA matrix
- [ ] H1 5 books, 2 read → "3 of 5 left to read" (check: unit)
- [ ] H2 All books read → "All read" (check: unit)
- [ ] H3 No books → empty string, and the element on the page is empty, with no visible space (check: unit + e2e)
- [ ] H4 Add a book, tick it, untick it, remove it → the line updates after each step without a reload (check: e2e)
- [ ] H5 Reload with a stored list → the line matches the list (check: e2e)
- [ ] W1 n/a: there are no accounts or roles. The app is local and has one user.
- [ ] F1 A stored book with no `read` field → counted as unread (check: unit)
- [ ] F2 Submitting an empty or whitespace title → list unchanged, line unchanged (check: e2e)
- [ ] F3 `books` in localStorage is missing → no books, so no line, and no error (check: e2e)
- [ ] E1 One unread book → "1 of 1 left to read" (check: unit)
- [ ] E2 One read book → "All read" (check: unit)
- [ ] E3 Remove the last unread book from a list where the rest are read → switches to "All read" (check: e2e)
- [ ] E4 Remove the last book → the line disappears (check: e2e)
- [ ] E5 Narrow screen (320px) with a large count such as "123 of 456 left to read" → the text wraps or fits, and nothing overflows (check: screenshot)
- [ ] I1 Two tabs open, change the list in one → the other tab shows the line for its own list after a reload. The app has no live sync today, so this is not a regression. (check: manual)
- [ ] I2 Fast repeated ticking → the line always matches the ticked state (check: e2e)
- [ ] A1 A screen reader announces the new line after a tick, add or remove, through `aria-live="polite"` (check: a11y)
- [ ] A2 The text has a contrast ratio of at least 4.5:1 against the page background (check: a11y)
- [ ] A3 n/a for locale: the app is English-only, and the issue gives the exact English copy.
- [ ] P1 1,000 books → the line is correct, and render shows no visible lag (check: unit for the count, manual for feel)

## Verification
- `npm test` → all tests pass, the new `leftToRead` tests included.
- `PORT=5190 npm run dev`, then open http://localhost:5190 → add, tick and remove books, and watch the line follow AC1–AC4. Never use port 5173.

## Assumptions
- "Above the list" means between the add form and the list, not above the heading or the form.
- The copy is exactly as the issue says: "3 of 5 left to read" and "All read". There is no special wording for one book ("1 of 1 left to read").
- The count covers all books. The app has no filters.
