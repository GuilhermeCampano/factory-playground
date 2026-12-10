---
format: factory/prd@1
product: Reading list
status: current
epics: [BOOK]
updated: 2026-12-10
---
# Reading list PRD

## Product

Reading list is a small web app for keeping the books you mean to read: add a title, tick it off when it's read,
rate it from one to five stars, and give it details (authors, year, cover) from a public book catalog, Open Library
(openlibrary.org). The list lives in the reader's own browser (localStorage); there is no account and no
server copy. Production is a static site on GitHub Pages. The app is also the playground the software factory builds
on, so it stays small and dependency-free.

## Users

- Reader: keeps one list in one browser, on a phone or a desktop; adds, ticks off, rates and removes books.

## Success

- Books arrive with details: of the books added after the book-details epic (BOOK) ships, at least 70% carry
  details, counted once 20 have been added. Measured from the owner's own list (its export file, or `books` in
  localStorage): a book's id starts with the time it was added, so the books added since the release can be told
  apart. One reader's list, so it is a signal, not a statistic.
- The catalog never blocks the list: adding a book works with the catalog down, on every run. Measured by the e2e test
  that answers the catalog with an error (CI, every pull request).

## Requirements

### Book details

- FR-1 A reader who adds a book sees it on the list at once, whether or not the catalog answers. (BOOK)
- FR-2 After adding a book, the reader sees up to five catalog matches for its title, each with its title, authors,
  year first published and cover when the catalog has them. (BOOK)
- FR-3 A reader can pick one match, which puts its authors, year first published and cover on that book's row. (BOOK)
- FR-4 A reader can keep just the title, which closes the matches and leaves the book without details. (BOOK)
- FR-5 When the catalog finds nothing, fails, or has not answered within 8 seconds, the reader is told whether it
  found nothing, failed or took too long; the book keeps its title, and the reader can skip details, or try again
  after a failure or a timeout. (BOOK)
- FR-6 A book without details shows a Find details button, which searches the catalog for its title again and shows
  the matches as in FR-2. (BOOK)
- FR-7 A reader can remove a book's details, which leaves its title, read state and rating as they were and brings
  back its Find details button. (BOOK)
- FR-8 A book whose details have no cover, or whose cover fails to load, shows a placeholder in the cover's place,
  never a broken image. (BOOK)
- FR-9 A book's details link to the book's page on Open Library. (BOOK)
- FR-10 A book's details survive export and import: a book exported with details is imported with the same details.
  (BOOK)
- FR-11 Matches are shown for one book at a time. An answer that arrives for a book whose matches were closed, that
  was removed, or that took too long, is ignored. (BOOK)
- NFR-1 A search sends only one book's title to the catalog, and only when the reader adds a book or presses Find
  details or Try again. Cover images are loaded from Open Library's cover server (which hands them over from
  archive.org) each time the list is shown, so those servers can see which books with details are on the list;
  nothing else about the list leaves the browser. (BOOK)
- NFR-2 Books saved before the book-details epic (BOOK), and books without details, load and behave exactly as
  before. If a book's stored details are malformed, the book shows without details and the stored value is left as
  it is until the reader picks a match or removes details. (BOOK)
- NFR-3 The matches and the Skip details, Try again, Find details and Clear details buttons can be reached
  and used with Tab, Enter and Escape alone, and each has an accessible name that names its book. (BOOK)
- NFR-4 Details are kept as data, never as addresses: a cover is a numeric Open Library cover id and a link is an
  Open Library work key (`/works/OL…W`); the page builds the image and link addresses from them, so a cover is only
  ever requested from Open Library's cover server. Anything else in stored details is ignored. Text from the catalog is shown
  as plain text, never as markup. (BOOK)

## Non-goals

- Search as you type: one search per add, per Find details or per Try again (BOOK, D2).
- Choosing for the reader: the catalog's first match is never kept without the reader picking it (BOOK, D2).
- Editing details by hand, and details beyond authors, year and cover, such as page counts, descriptions or ISBNs
  (BOOK, D4).
- A second catalog to fall back on (BOOK, D1).
- A server of our own between the page and the catalog: production has no server to run it (BOOK).

## Risks

- Open Library is slow, down or changes its response format: books arrive without details. Held down by FR-1, FR-5 and FR-6
  (the book is added first, the failure is shown, and Find details tries again later) and by reading the answer
  defensively, keeping only fields that check out (NFR-4).
- Open Library learns which titles a reader searches, and its cover server (and archive.org, which serves the images)
  sees which books with details are on the list each time the list is opened: a privacy cost of the feature. Held down by NFR-1 (one title per search, and
  only as part of adding a book or when the reader asks) and stated at the top of the matches, before any result
  ("Matches from Open Library").
- The reader picks the wrong match and keeps wrong details. Held down by FR-3, FR-4 and FR-7 (the reader chooses, and can
  remove details and find them again).
- The import planned in issue #17 drops fields it does not know, so details would be lost moving browsers. Held down by
  FR-10 and its story, which waits on #17 (BOOK, D5).

## Changelog

- 2026-12-10 BOOK: FR-1 to FR-11, NFR-1 to NFR-4.
