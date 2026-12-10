# Book details from a catalog: stories

Each section is one story, in build order. The hand-off copies a story's value line and criteria into its issue.
The records they build on are AD-1 to AD-4 in `docs/product/architecture.md`; the screens are Reading list and Book
matches in `docs/product/EXPERIENCE.md`, drawn in `docs/epics/book-details/mockups/index.html`.

## BOOK-01: Book details logic

A book can hold the details of a catalog match, and every rule about what counts as valid details lives in one tested
place (`src/list.js`), so the page, the import and the catalog search all read them the same way (AD-2).

Layer: data. Serves: FR-3, FR-7, NFR-2, NFR-4. Depends on: none.

- Given a book with `details: { key: '/works/OL893414W', authors: ['Frank Herbert'], year: 1965, coverId: 11481354 }`,
  when `detailsOf(book)`, then it returns those same details.
- Given a book with no `details`, or `details` that is not an object, or whose `key` is missing or doesn't match the
  whole of `^/works/OL\d+W$` (such as `.evil.com/works/OL1W` or `/works/OL1W/x`), when `detailsOf(book)`, then it
  returns `null`.
- Given details with `year: '1965'` and `coverId: 0`, when `detailsOf(book)`, then it returns the `key` and `authors`
  with no `year` and no `coverId`.
- Given authors with empty, non-string and over-200-character names among 14 entries, when `detailsOf(book)`, then it
  first drops those names, then keeps the first 10 of the rest.
- Given a list of three books, when `setDetails(list, id, details)` with valid details, then only that book gains them
  (as `detailsOf` returns them), and its `id`, `title`, `read` and `rating` are unchanged; when
  `setDetails(list, id, null)`, then that book has no `details` property at all.
- Given an unknown id, or non-null details for which `detailsOf({ details })` returns `null`, when `setDetails`, then
  the list comes back unchanged.
- Given a book with malformed `details` (such as `{ key: 'x' }`), when `toggleRead` or `setRating` runs on it, then the
  stored `details` value comes through untouched.
- Given `coverUrl(11481354)`, then it returns `https://covers.openlibrary.org/b/id/11481354-M.jpg?default=false`; given
  anything but a positive integer, then `null`.
- Given `workUrl('/works/OL893414W')`, then it returns `https://openlibrary.org/works/OL893414W`; given any other
  string, then `null`.
- Given `detailsLine(details)`, then it joins the authors part and the year with " · ": up to two authors are listed
  ("Frank Herbert", "Ann VanderMeer, Jeff VanderMeer"); three or more list the first two and "and <n> more" ("Ann
  VanderMeer, Jeff VanderMeer and 1 more"); a missing part is left out with its separator ("1965"); with neither, it
  returns an empty string.

## BOOK-02: Catalog search

The page can ask Open Library for up to five matches for a title and always gets one plain answer back (matches,
none, failed, timed out or aborted), never an exception, so every panel state has one source (AD-1, AD-3).

Layer: data. Serves: FR-2, FR-5, FR-11, NFR-1, NFR-4. Depends on: BOOK-01.

- Given a fake `fetch` answering `200` with three usable docs, when `searchCatalog('Dune', { fetch })`, then it returns
  `{ kind: 'matches', matches }` with three `{ title, details }` in the answer's order, each `details` built from
  `key`, `author_name`, `first_publish_year` and `cover_i` as `detailsOf` returns them.
- Given any title, when `searchCatalog` calls `fetch`, then the URL is exactly
  `https://openlibrary.org/search.json?title=<the title, URL-encoded>&fields=key,title,author_name,first_publish_year,cover_i&limit=5`;
  no other title, read state or rating is sent.
- Given seven docs, two of them without a `title` or with a `key` that is not a work key, when `searchCatalog`, then
  the matches are the first five usable docs, in order.
- Given `docs: []`, or docs none of which are usable, when `searchCatalog`, then it returns `{ kind: 'none' }`.
- Given a `500`, a `429`, a `fetch` that rejects, a body that is not JSON, or a `200` whose `docs` is missing or not an
  array, when `searchCatalog`, then it returns `{ kind: 'failed' }`.
- Given a `fetch` that never answers and `timeoutMs: 20`, when `searchCatalog`, then it returns `{ kind: 'timeout' }`
  within 200 ms; given no `timeoutMs`, then the limit is 8000 ms.
- Given a `signal` that is aborted while the request is out, when `searchCatalog`, then it returns
  `{ kind: 'aborted' }`.
- This story updates `docs/review/dependency-free.md` to allow a `fetch` to `https://openlibrary.org` and images from
  `https://covers.openlibrary.org` (and the `archive.org` addresses it redirects to), and still no script, font or
  style from another origin.

## BOOK-03: Details on each book's row

A book with details shows its cover, authors and year under its title, with a link to Open Library and a way to clear
them, so the list is recognisable at a glance (Reading list screen).

Layer: ui. Serves: FR-7, FR-8, FR-9, NFR-2, NFR-4. Depends on: BOOK-01.

- Given stored books with details, when the page loads, then each such row shows a 40×60 cover from
  `coverUrl(details.coverId)`, the title, `detailsLine(details)` under it, then View on Open Library (to
  `workUrl(details.key)`, opening in a new tab) and Clear details on a line of their own, away from Remove.
- Given a book whose details have no `coverId`, or whose cover image fails to load, then a 40×60 placeholder box shows
  in its place and no broken image is ever drawn.
- Given books saved before this epic (no `details`) or with malformed `details`, when the page loads, then they show
  as before, with no cover box and no details line, and their stored value is not changed.
- Given a book with details, when the reader presses Clear details, then the book loses its `details`, keeps its
  title, read state and rating, and focus moves to that row's read checkbox after the redraw (BOOK-05 moves it to Find
  details).
- Given a title or author containing `<b>` or `<img src=x onerror=…>`, then it shows as plain text.
- Given a screen reader, then the cover has `alt=""`, and View on Open Library and Clear details are named
  "View <title> on Open Library" and "Clear details for <title>".
- Given a 390 px window, then the stars sit on their own line, the details line wraps under the title, and nothing
  scrolls sideways at 320 px; given a cover still loading, then its 40×60 box is already there and the row doesn't
  move when it arrives.
- Given the browser tests, then every request to `covers.openlibrary.org` is answered by a route from fixtures in
  `e2e/` (AD-4).
- Given `node scripts/screens.js`, then the phone and desktop screenshots show a list seeded with books with and
  without details, with covers answered from the same fixtures, and no request reaches Open Library (AD-4).

## BOOK-04: Matches panel on Add

After adding a book, the reader picks the right book from Open Library's matches or skips, and the list never waits
for the catalog (Book matches screen, Add a book with details journey).

Layer: ui. Serves: FR-1, FR-2, FR-3, FR-4, FR-5, FR-11, NFR-1, NFR-3. Depends on: BOOK-01, BOOK-02, BOOK-03.

- Given the catalog answers slowly, when the reader adds "Dune", then the book is on the list and saved at once, and
  the panel under the Add form shows "Matches for “Dune” from Open Library" and "Looking up…".
- Given the catalog answers with matches, then up to five show, each with its cover, title and `detailsLine`, as a
  button named "<title>, <detailsLine>" (leaving out an empty details line).
- Given matches, when the reader picks one, then the panel closes, that book's row shows the picked details, and focus
  is in the Add field.
- Given the panel is open, when the reader presses Skip details or Escape, then the panel closes, the book keeps just
  its title, and focus is in the Add field.
- Given the search comes back `none`, then the panel shows "No match for “<title>”. Check the spelling: remove the book
  and add it again." and Skip details.
- Given the search comes back `failed`, then the panel shows "Couldn't reach Open Library.", Try again and Skip
  details; given `timeout`, "Open Library took too long to answer.", Try again and Skip details. Try again sends one
  new search and shows "Looking up…".
- Given the panel was closed (picked, skipped or Escape) or its search timed out, when the late answer arrives, then
  nothing on the page changes.
- Given the panel is open for one book, when the reader adds another, then the panel switches to the new book, the
  first keeps just its title, and an answer for the first is ignored; when the reader removes the book whose panel is
  open, then the panel closes.
- Given the catalog is down (every search answered with an error), when the reader adds three books, then all three are
  on the list and saved.
- Given the page loads, then no request goes to `openlibrary.org` until the reader adds a book or presses Try again.
- Given a keyboard alone, then Tab reaches each match, Try again and Skip details in order, Enter picks, and the status
  line is an `aria-live="polite"` region.
- Given a 390 px window, then each match fills the panel's width and nothing scrolls sideways at 320 px.
- Given the browser tests, then every request to `openlibrary.org/search.json` is answered by a route from fixtures in
  `e2e/`, and a test fails if one is not (AD-4).

## BOOK-05: Find details on books without details

Books already on the list, skipped ones and ones whose lookup failed can still get details, with the same panel
(Reading list and Book matches screens, Find details journey).

Layer: ui. Serves: FR-6, FR-7, FR-11, NFR-1, NFR-3. Depends on: BOOK-04.

- Given a book without details, or with malformed details, then its row shows a Find details button named "Find
  details for <title>".
- Given Find details is pressed, then the panel opens under the Add form for that book's title, scrolls into view, and
  focus moves to its heading.
- Given matches after Find details, when the reader picks one, then the panel closes, the row shows the details, and
  focus moves to that row's View on Open Library link after the redraw.
- Given the panel was opened by Find details, when the reader presses Skip details or Escape, then focus moves back to
  that row's Find details button.
- Given the search comes back `none` after Find details, then the panel shows "No match for “<title>” in Open
  Library." and Skip details (no advice to remove the book).
- Given a book with details, when the reader presses Clear details, then Find details shows on that row and focus
  moves to it (this replaces BOOK-03's focus rule and its test).
- Given the panel is open for one book, when the reader presses Find details on another row, then the panel switches
  to that book and an answer for the first is ignored.
- Given the page loads, then no request goes to `openlibrary.org` until the reader adds a book or presses Find details
  or Try again.

## BOOK-06: Import keeps book details

A reader moving the list to another browser keeps the details they picked, instead of losing them on import (AD-2).
Waits for the import from #17 to be merged.

Layer: data. Serves: FR-10. Depends on: BOOK-01, #17.

- Given a list with a book with details, when `exportBooks(list)`, then the file holds that book's `details` exactly as
  stored.
- Given an import file with a book whose `details` `detailsOf` accepts, when `importBooks`, then the imported book has
  the details `detailsOf` returns.
- Given an import file with a book whose `details` is malformed (`{ key: 'x' }`, a string, an array), when
  `importBooks`, then the book is imported without `details`, and the rest of its import is unchanged.
- Given an export of a list with details, when it is imported into an empty list, then every book's details are equal
  to the originals.
