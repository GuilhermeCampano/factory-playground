# Filter by read status (read-filter)
Idea: Filter the list: let me switch between All, To read and Read, and remember my choice.
Status: done. Parent #11; stories #12 → #13 (#13 also waits for #7). Brief PR #10, not merged.

## Brief
**Problem.** Once the list is longer than a screen, the books I still want to read are mixed in with the ones I've finished. To pick my next book I scroll past everything I've already read.

**Who.** Anyone keeping a reading list in this app (single user, data in localStorage).

**Success.**
- One click switches the list between All, To read and Read.
- The choice survives a reload.
- The status line keeps counting every book, whichever view is shown.
- Books saved without a `read` field show under To read.
- `npm test` and `npm run e2e` cover each of these, and the existing tests still pass.

**In scope.** A three-way filter control above the list, the choice remembered in localStorage, and a message when the chosen view has no books.

**Out of scope.** Search, filtering by rating, a count on each option, filters synced across devices, more than one filter at once.

**Risks.**
- A book added while "Read" is selected would be hidden at once, so it looks lost (handled in Screens).
- Ticking a book in the "To read" view makes it leave that view. That's expected for a filter, and the status line announces the new count.
- The filter has to combine with the coming "Sort by rating" toggle (#7): filter first, then sort.
- #6 and #7 edit the same part of `index.html`, so the page story has to wait for #7 to avoid a merge conflict.
- A bad stored value must not break the page; it falls back to All.
## Screens
One screen, the list. There are no mockups; the options were described in words (Decision 2).

**Options considered.**
- **A. Segmented switch (chosen).** Three joined buttons above the list: a native radio group, one click to switch, all options visible, arrow keys and screen readers work out of the box.
- **B. "Show" dropdown.** Compact, but hides the options and takes two clicks.
- **C. Tabs.** Looks like A, but needs hand-written tab roles and arrow-key handling for the same result.

**Chosen design.**
- **Control:**
  - Sits between the status line and the list, in the same row as the coming "Sort by rating" checkbox (#7).
  - A `fieldset` with the legend "Show" (hidden visually, read by screen readers), holding three radios styled as joined buttons: **All**, **To read**, **Read**.
  - The selected one looks pressed. All is selected on a first visit.
- **What each option shows:**
  - All: every book.
  - To read: books not marked read (including old books with no `read` field).
  - Read: books marked read.
  - Added order is kept; with #7's sort on, the visible books are sorted.
- **Status line:** unchanged. It counts every book whichever option is selected ("3 of 10 left to read").
- **Empty view** (books exist, none match):
  - To read shows "Nothing left to read."
  - Read shows "No books read yet."
  - The message sits where the list would be.
- **Empty list** (no books at all): the control still shows, with All selected; no message, the same as today.
- **Adding a book while "Read" is selected:** the filter switches to All (and that is saved), so the new book is visible.
- **Ticking or unticking a book:** it leaves the current view right away if it no longer matches; the status line announces the new count.
- **Phone:** the three options fit in one row at 320px. When #7's checkbox shares the row, the row wraps, the switch on top.
- **Desktop:** the switch and the sort checkbox sit side by side above the list.
- **No loading, failed or signed-out states** (local data only).
## Architecture
Not needed. The change stays inside `src/list.js` (one pure function) and the page script in `index.html`, the same two parts as today.

## Data and contracts
- **Choice:** the filter choice is stored under its own localStorage key, `filter`.
  - `"unread"` means To read, `"read"` means Read; absent means All. Choosing All removes the key.
  - Any other stored value (unknown string, garbage) reads as All and does not break the page.
- **Books:** the book shape is unchanged. A book counts as read only when `read === true`, so a missing or non-boolean `read` counts as To read. This matches `leftToRead`.
- **Contract:** a new pure function in `src/list.js`, `byStatus(list, filter)`. It returns the books matching `'unread'` or `'read'`, keeps their order and does not change the input. Any other `filter` returns every book.
- No API, money, sign-in, limits or infrastructure.
## Stories
1. **Filter logic.** A pure `byStatus(list, filter)` in `src/list.js`, so the page story stays thin.
   - Given books read, unread, read, unread, when `byStatus(list, 'unread')`, then only the two unread books come back, in added order.
   - Given the same list, when `byStatus(list, 'read')`, then only the two read books come back, in added order.
   - Given any list, when `byStatus(list, 'all')` or with an unknown filter (`undefined`, `'garbage'`), then every book comes back.
   - Given a stored book with no `read` field (or `read: "yes"`), when `byStatus(list, 'unread')`, then it is included; with `'read'`, it is not.
   - Given any list, when `byStatus` is called, then the input list is not changed.
   - Given an empty list, when `byStatus` is called with any filter, then it returns an empty list.
   Depends on: none.
2. **Filter switch on the page.** Switch between All, To read and Read in one click, and find it as I left it.
   - Given read and unread books, when I pick "To read", then only unread books show; when I pick "Read", only read books show; when I pick "All", every book shows.
   - Given "To read" is picked, when I reload, then "To read" is still picked and the list is still filtered.
   - Given a bad value stored under `filter`, when the page loads, then All is picked and every book shows.
   - Given "To read" is picked, when I tick a book as read, then it leaves the list and the status line still counts every book ("2 of 3 left to read").
   - Given "Read" is picked, when I add a book, then the filter switches to All and the new book shows.
   - Given books but none unread, when I pick "To read", then "Nothing left to read." shows; given none read, when I pick "Read", then "No books read yet." shows.
   - Given "Sort by rating" (#7) is on, when a filter is picked, then the visible books are filtered and then sorted.
   - Given a screen reader, when I reach the switch, then it reads as a group named "Show" with three radio options; given a phone width of 320px, then the three options fit in one row.
   Depends on: story 1, #7 (both edit the same row in `index.html`; doing them one after the other avoids a merge conflict).

## Decisions (numbered, newest last: question → answer)
The owner delegated every decision for this run; each answer below is the recommended option, taken on their behalf.

1. Go, smaller, or drop? → Go, as described. A one-state "Hide read" checkbox was the cheaper option, but a three-way switch costs about the same and is what was asked for. Worth it once a list is longer than a screen.
2. Which control? → A segmented switch (native radio group) labelled All / To read / Read, above the list, beside the coming sort toggle. A dropdown or tabs were rejected.
3. What does the status line count? → Every book, whichever view is shown. This matches the issue-1 spec.
4. What does an empty view say? → To read shows "Nothing left to read."; Read shows "No books read yet."; an empty list stays as it is today.
5. What happens when you add a book while "Read" is selected? → The filter switches to All (and is saved), so the new book doesn't seem to vanish.
6. How is the choice stored? (data; normally the owner's call, taken on their behalf this run) → A localStorage key, `filter`, holding `"unread"` or `"read"`; absent or unknown means All. It mirrors `sortByRating` from the star-rating idea.
7. What counts as read? → Only `read === true`; anything else is To read, the same rule as `leftToRead`.
8. Story order and first release? → Two stories, as the owner asked: logic (1), then the page (2), both in the first release. Story 2 also waits for #7.
9. Merge the brief before the issues? → No. The owner said to go straight to the issues after opening the PR; nothing is merged in this run.

## Open questions
None.
