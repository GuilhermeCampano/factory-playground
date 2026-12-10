---
format: factory/epic@1
code: BOOK
title: Book details from a catalog
status: ready
issue: '#29'
impact: high
created: 2026-12-10
updated: 2026-12-10
---
# Book details from a catalog

## Idea

Book details from a catalog

## Steps

| Step | Status | Artifact | Outcome |
| --- | --- | --- | --- |
| Forge | done | [forge.md](book-details/forge.md) | Go, smaller: pick from Open Library matches on add, Find details on bare rows |
| PRD | done | [PRD](../product/PRD.md#book-details) | FR-1 to FR-11, NFR-1 to NFR-4 |
| UX | done | [EXPERIENCE](../product/EXPERIENCE.md#book-matches) | Option A, one matches panel under the Add form, for Add and Find details |
| Mockups | done | [BOOK mockups](book-details/mockups/index.html) | 2 screens, 6 states each, phone and desktop; Option A drawn in full |
| Architecture | done | [AD-1 to AD-4](../product/architecture.md#ad-1-the-page-asks-open-library-directly) | Browser calls Open Library; details stored as checked data; one search, 8 s, late answers dropped; tests never call it |
| Stories | done | [stories.md](book-details/stories.md) | 6 stories, in order, 1 feature |
| Hand-off | done | [#29](https://github.com/GuilhermeCampano/factory-playground/issues/29) | Epic #29, stories #30 to #35, feature #36; plan PR #28 |

## Decisions

- D1 Go, smaller, or drop? → Smaller: details for added books from one catalog, picked by the reader, with Find details
  on rows without them; no page counts, descriptions or hand editing (Claude for the owner (recommended)).
- D2 Take the catalog's first match, or let the reader pick? → The reader picks from up to five matches, or keeps just
  the title; one search per add, never as they type. A wrong first match kept silently is worse than none (Claude for
  the owner (recommended)).
- D3 What happens to books without details (already on the list, skipped, or whose lookup failed)? → A Find details
  action on the row opens the same matches. The other option, no backfill, left failed lookups bare for good (Claude
  for the owner (recommended)).
- D4 Which details? → Authors, the year first published and the cover, plus the book's Open Library link. Page counts
  are left out: the field is undocumented (Claude for the owner (recommended)).
- D5 The import planned in #17 drops fields it doesn't know: where do details on import get fixed? → In this epic, as
  its last story, which waits on #17 being merged; export already writes books exactly as stored. The other option,
  reopening #17's plan, would change work the owner has not approved yet (Claude for the owner (recommended)).
- D6 The PRD's scope (FR-1 to FR-11, NFR-1 to NFR-4), success measures and non-goals → Accepted as written (Claude for
  the owner (recommended)).
- D7 Where do the matches open? → Option A: one panel under the Add form, for Add and for Find details, with Skip
  details. B (inside the book's row) pushed the list off a phone screen after every add; C (a dialog) interrupted
  every add (Claude for the owner (recommended)).
- D8 What happens to a misspelled title that finds nothing? → The empty state says to check the spelling, remove the
  book and add it again. No editable search field in the panel: it would send text other than the title (NFR-1) and
  widen the scope (Claude for the owner (recommended)).
- D9 Where does the lookup run? → AD-1: the page calls Open Library from the browser. Our own API doesn't exist in
  production, and Google Books needs a key a static page can't keep secret (Claude for the owner (recommended)).
- D10 How are details stored? → AD-2: an optional `details: { key, authors, year, coverId }` on the book, checked by
  `detailsOf`; covers and links are built from the id and key, never stored as addresses (Claude for the owner
  (recommended)).
- D11 How do searches fail and overlap? → AD-3: one search at a time, aborted when the panel moves on, 8 seconds, five
  plain results (matches, none, failed, timeout, aborted), no automatic retry (Claude for the owner (recommended)).
- D12 How are tests kept off Open Library? → AD-4: a fake `fetch` in unit tests, Playwright routes from fixtures in
  browser tests and in the hand-off screenshots (Claude for the owner (recommended)).
- D13 In what order, and what goes in the first release? → BOOK-01 to BOOK-05 in that order (logic, search, rows, panel
  on Add, Find details) as the first release; BOOK-06 follows whenever #17 is merged. Production gets the feature only
  once BOOK-04 is merged, since rows alone add nothing a reader can trigger (Claude for the owner (recommended)).
- D14 A search that finds nothing after Find details: the same copy as after Add? → No: after Find details it says only
  "No match for “<title>” in Open Library.", since advice to remove the book would throw away its read state and
  rating. FR-5's Try again applies to a failure or a timeout, not to no match (Claude for the owner (recommended)).

## Stories

| Code | Issue | Title | Layer | Serves | Depends on |
| --- | --- | --- | --- | --- | --- |
| BOOK-01 | #30 | Book details logic | data | FR-3, FR-7, NFR-2, NFR-4 | |
| BOOK-02 | #31 | Catalog search | data | FR-2, FR-5, FR-11, NFR-1, NFR-4 | BOOK-01 |
| BOOK-03 | #32 | Details on each book's row | ui | FR-7, FR-8, FR-9, NFR-2, NFR-4 | BOOK-01 |
| BOOK-04 | #33 | Matches panel on Add | ui | FR-1, FR-2, FR-3, FR-4, FR-5, FR-11, NFR-1, NFR-3 | BOOK-01, BOOK-02, BOOK-03 |
| BOOK-05 | #34 | Find details on books without details | ui | FR-6, FR-7, FR-11, NFR-1, NFR-3 | BOOK-04 |
| BOOK-06 | #35 | Import keeps book details | data | FR-10 | BOOK-01, #17 |

## Features

| Feature | Issue | Stories | Journey |
| --- | --- | --- | --- |
| Book details | #36 | BOOK-04, BOOK-02, BOOK-01, BOOK-03, BOOK-05 | A reader adds "Dune", picks Frank Herbert's from the Open Library matches, sees its cover and "Frank Herbert · 1965" on the row, clears them, and gets them back with Find details |

## Open questions

None.
