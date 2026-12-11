---
format: factory/experience@1
status: current
epics: [BOOK]
updated: 2026-12-10
---
# Reading list experience

## Journeys

### Add a book with details
Stories: BOOK-02, BOOK-04, BOOK-01, BOOK-03
1. **Reader** types "Dune" in the Add field on Reading list and presses Add.
2. **Page** adds "Dune" to the end of the list at once and opens Book matches under the Add form: "Matches for “Dune”
   from Open Library", with "Looking up…" while it waits.
3. **Open Library** answers; Book matches shows up to five matches, each with its cover, title, authors and year.
4. **Reader** picks "Dune, Frank Herbert · 1965". Book matches closes and the Dune row shows its cover, "Frank Herbert ·
   1965", and View on Open Library and Clear details. Focus is back in the Add field, ready for the next book.
5. **Reader** who sees no right match presses Skip details instead: the row keeps just its title and a Find details
   button.

### Find details for a book already on the list
Stories: BOOK-05, BOOK-03
1. **Reader** presses Find details on a book without details on Reading list (one added before BOOK, skipped, or
   whose lookup failed).
2. **Page** opens Book matches under the Add form for that book's title, scrolls it into view and moves focus to its
   heading.
3. **Reader** picks a match (the row gains its details, and focus goes to that row's View on Open Library link) or
   presses Skip details (focus goes back to that row's Find details button).

## Screens

### Reading list
Stories: BOOK-03, BOOK-05
Mockup: [Reading list frames](../epics/book-details/mockups/index.html#reading-list)

| State | The user sees | The user can |
| --- | --- | --- |
| normal | rows with details: a 40×60 cover, the title, "Frank Herbert · 1965" under it, then View on Open Library and Clear details; rows without details: the title and Find details under it; every row keeps its checkbox, stars and Remove | read, rate, remove, open the book on Open Library, clear details, find details |
| empty | the heading and the Add form only, as before | add a book |
| loading | n/a: the list is saved in this browser, so it shows at once; covers have their space reserved while they load | |
| failed | a cover that fails to load shows the placeholder box in its place; the rest of the row is unchanged | everything as in normal |
| at a limit | a long title wraps; a book with five authors shows "Ursula K. Le Guin, Brian Attebery and 3 more · 2016" | everything as in normal |
| signed out | n/a: there are no accounts | |
| no cover | a book whose details have no cover shows the placeholder box, then its title and details | everything as in normal |
| without details | the title and a Find details button under it, no cover box | find details, and everything else as before |

Copy: "Find details", "View on Open Library", "Clear details". The details line is authors and year joined by " · ",
and a missing part is left out with its separator.

### Book matches
Stories: BOOK-04, BOOK-05
Mockup: [Book matches frames](../epics/book-details/mockups/index.html#book-matches)

| State | The user sees | The user can |
| --- | --- | --- |
| loading | "Matches for “Dune” from Open Library" and "Looking up…" | skip details |
| normal | the heading, then up to five matches, each a cover, the title, and the authors and year | pick a match, skip details |
| empty | after Add: the heading and "No match for “Dnue”. Check the spelling: remove the book and add it again."; after Find details: "No match for “Dnue” in Open Library." | skip details |
| failed | the heading and "Couldn't reach Open Library." | try again, skip details |
| timed out | the heading and "Open Library took too long to answer." | try again, skip details |
| at a limit | the first five matches in Open Library's order, then "Not here? Skip details." | pick a match, skip details |
| signed out | n/a: there are no accounts | |

Copy: the heading is "Matches for “<title>” from Open Library" in every state. The buttons are "Try again" and
"Skip details". A match button's accessible name is "<title>, <details line>" (for example "Dune, Frank Herbert ·
1965"), so it holds the button's visible text; ", <details line>" is left out when the catalog has no authors or year.

## Feedback

- Adding a book never waits: the row appears at once and Book matches opens with "Looking up…".
- Picking a match closes the panel and the row shows its details at once; covers fill in as they load, in a box that
  was already there.
- A failed or slow lookup says which, in the panel, with Try again; nothing on the list is lost or changed.
- Clear details takes effect at once with no undo: the book keeps its title, read state and rating, and Find details
  brings the details back.

## Accessibility

WCAG 2.1 AA. Book matches is a region labelled by its heading. Its status line ("Looking up…", the empty, failed and
timed-out messages) is an `aria-live="polite"` region, so a screen reader hears each change. Tab reaches the matches in
order, then Try again and Skip details; Enter picks; Escape anywhere in the panel skips details. Focus after the panel
closes: the Add field after an add; after Find details, the row's View on Open Library link if a match was picked, or
its Find details button if not. After Clear details, focus goes to that row's Find details button. The page redraws
the list on every change, so each target is found again by its book's id after the redraw. Find details, View on Open
Library and Clear details name their book ("Find details for Dune"). Every control is at least 24×24 px.

## Rules

- UX-4 Book matches is open for one book at a time. Adding another book or pressing Find details on another row
  switches it to that book; the earlier book stays on the list without details, with its Find details button. (BOOK)
- UX-5 An answer for a book whose panel was closed or switched, that was removed, or that took too long is ignored.
  Removing the book whose matches are open closes the panel. (BOOK)
- UX-6 Book matches names Open Library in its heading in every state, loading included, so the reader knows where the
  title is sent before any result shows. (BOOK)
- UX-7 The page sends the catalog nothing until the reader adds a book, presses Find details or presses Try again.
  (BOOK)
