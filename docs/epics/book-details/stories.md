# Book details from a catalog: stories

Each section is one story, in build order. The hand-off copies a story's value line and criteria into its issue.
The records they build on are AD-1 to AD-4 in `docs/product/architecture.md`; the screens are Reading list and Book
matches in `docs/product/EXPERIENCE.md`.

## BOOK-01: Book details logic

A book can hold the details of a catalog match, and every rule about what counts as valid details lives in one tested
place (`src/list.js`), so the page, the import and the catalog search all read them the same way (AD-2).

Layer: data. Serves: FR-3, FR-7, NFR-2, NFR-4. Depends on: none.

- Given a book with `details: { key: '/works/OL893414W', authors: ['Frank Herbert'], year: 1965, coverId: 11481354 }`,
  when `detailsOf(book)`, then it returns those same details.
- Given a book with no `details`, or `details` that is not an object, or whose `key` is missing or doesn't match the
  whole of `^/works/OL\d+W$` (such as `.evil.com/works/OL1W` or `/works/OL1W/x`), when `detailsOf(book)`, then it
  returns `null`.
- Given details with `year: '1965'`, `coverId: 0` and `authors: ['Frank Herbert', '', 7]`, when `detailsOf(book)`, then
  it returns the `key`, `authors: ['Frank Herbert']`, and no `year` or `coverId`; given 12 authors, or one of 201
  characters, then it keeps the first 10 and drops the long one.
- Given a list of three books, when `setDetails(list, id, details)` with valid details, then only that book gains them,
  and its `id`, `title`, `read` and `rating` are unchanged; when `setDetails(list, id, null)`, then that book has no
  `details` property at all.
- Given an id not in the list, or details that `detailsOf` would refuse, when `setDetails`, then the list comes back
  unchanged.
- Given a book with malformed `details` (such as `{ key: 'x' }`), when `toggleRead` or `setRating` runs on it, then the
  stored `details` value comes through untouched.
- Given a cover id of `11481354`, when `coverUrl(11481354)`, then it returns
  `https://covers.openlibrary.org/b/id/11481354-M.jpg?default=false`; given anything but a positive integer, then
  `null`.
- Given the key `/works/OL893414W`, when `workUrl(key)`, then it returns `https://openlibrary.org/works/OL893414W`;
  given any other string, then `null`.
- Given details with authors `['Ann VanderMeer', 'Jeff VanderMeer', 'A', 'B', 'C']` and year 2016, when
  `detailsLine(details)`, then it returns `Ann VanderMeer, Jeff VanderMeer and 3 more · 2016`; with one author and no
  year, `Frank Herbert`; with no authors and a year, `1965`; with neither, an empty string.

## BOOK-02: Catalog search

The page can ask Open Library for up to five matches for a title and always gets one plain answer back (matches,
none, failed, timed out or aborted), never an exception, so every panel state has one source (AD-1, AD-3).

Layer: data. Serves: FR-2, FR-5, FR-11, NFR-1, NFR-4. Depends on: BOOK-01.

- Given a fake `fetch` answering `200` with three usable docs, when `searchCatalog('Dune', { fetch })`, then it returns
  `{ kind: 'matches', matches }` with three `{ title, details }` in the answer's order, each `details` as `detailsOf`
  accepts it (from `key`, `author_name`, `first_publish_year`, `cover_i`).
- Given any title, when `searchCatalog` calls `fetch`, then the URL is exactly
  `https://openlibrary.org/search.json?title=<the title, URL-encoded>&fields=key,title,author_name,first_publish_year,cover_i&limit=5`
  and nothing else about the list is sent.
- Given seven docs, two of them without a `title` or with a `key` that is not a work key, when `searchCatalog`, then
  the matches are the first five usable docs, in order.
- Given `docs: []`, or docs none of which are usable, when `searchCatalog`, then it returns `{ kind: 'none' }`.
- Given a `500`, a `429`, a `fetch` that rejects, a body that is not JSON, or a `200` whose `docs` is missing or not an
  array, when `searchCatalog`, then it returns `{ kind: 'failed' }`.
- Given a `fetch` that never answers and `timeoutMs: 20`, when `searchCatalog`, then it returns `{ kind: 'timeout' }`
  after about 20 ms.
- Given a `signal` that is aborted while the request is out, when `searchCatalog`, then it returns
  `{ kind: 'aborted' }`.
- Given `docs/review/dependency-free.md`, when this story is merged, then it says a page may `fetch` from
  `https://openlibrary.org` and load images from `https://covers.openlibrary.org` (and the `archive.org` addresses it
  redirects to), and still no script, font or style from another origin.

## BOOK-03: Details on each book's row

A book with details shows its cover, authors and year under its title, with a link to Open Library and a way to clear
them, so the list is recognisable at a glance (Reading list screen).

Layer: ui. Serves: FR-7, FR-8, FR-9, NFR-2, NFR-4. Depends on: BOOK-01.

- Given stored books with details, when the page loads, then each such row shows a 40×60 cover from
  `coverUrl(details.coverId)`, the title, `detailsLine(details)` under it, then View on Open Library (to
  `workUrl(details.key)`, opening in a new tab) and Clear details.
- Given a book whose details have no `coverId`, or whose cover image fails to load, then a 40×60 placeholder box shows
  in its place and no broken image is ever drawn.
- Given books saved before BOOK (no `details`) or with malformed `details`, when the page loads, then they show exactly
  as before, with no cover box, and their stored value is not changed.
- Given a book with details, when the reader presses Clear details, then the book loses its `details`, keeps its
  title, read state and rating, and focus moves to that row's read checkbox after the redraw.
- Given a title or author containing `<b>` or `<img src=x onerror=…>`, then it shows as plain text.
- Given a screen reader, then the cover has `alt=""`, and View on Open Library and Clear details are named
  "View <title> on Open Library" and "Clear details for <title>".
- Given a 390 px wide window, then the row matches the Reading list frames (normal, failed, at a limit, no cover) and
  nothing scrolls sideways at 320 px; covers keep their box while loading, so the row doesn't jump.
- Given the browser tests, then every request to `covers.openlibrary.org` is answered by a route in the test (AD-4).
- Given `node scripts/screens.js`, then the phone and desktop screenshots show a list seeded with books with and
  without details, with covers answered from the e2e fixtures, and no request reaches Open Library (AD-4).

## BOOK-04: Matches panel on Add and Find details

After adding a book, or pressing Find details on one without details, the reader picks the right book from Open
Library's matches or skips, and the list never waits for the catalog (Book matches screen).

Layer: ui. Serves: FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, FR-7, FR-11, NFR-1, NFR-3. Depends on: BOOK-01, BOOK-02,
BOOK-03.

- Given the catalog answers slowly, when the reader adds "Dune", then the book is on the list and saved at once, and
  the panel shows "Matches for “Dune” from Open Library" and "Looking up…".
- Given the catalog answers with matches, then up to five show, each with its cover, title and details line, as a
  button named "<title>, <authors>, <year>".
- Given matches, when the reader picks one, then the panel closes, that book's row shows the picked details, and focus
  is in the Add field.
- Given the panel is open, when the reader presses Skip details or Escape, then the panel closes and the book keeps
  just its title, with Find details; focus goes to the Add field after an add, or to the row's Find details after Find
  details.
- Given the catalog answers no docs, an error, or nothing within 8 seconds, then the panel shows "No match for
  “<title>”. Check the spelling: remove the book and add it again.", "Couldn't reach Open Library." with Try again, or
  "Open Library took too long to answer." with Try again; Try again sends one new search.
- Given the catalog is down (every request answered with an error), when the reader adds three books, then all three
  are on the list and saved.
- Given a book without details, then its row shows Find details (named "Find details for <title>"); pressing it opens
  the panel for that title, scrolls it into view and moves focus to its heading. Given a book whose details were
  cleared, then Find details shows again and focus goes to it after Clear details.
- Given the panel is open for one book, when the reader adds another book or presses Find details on another row, then
  the panel switches to that book and an answer for the first is ignored; when the reader removes the book whose
  panel is open, then the panel closes.
- Given the page loads, then no request goes to `openlibrary.org` until the reader adds a book or presses Find details
  or Try again.
- Given a keyboard alone, then Tab reaches each match, Try again and Skip details in order, Enter picks, and the
  status line is an `aria-live="polite"` region.
- Given a 390 px and a 1280 px window, then the panel matches the Book matches frames.

## BOOK-05: Import keeps book details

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
