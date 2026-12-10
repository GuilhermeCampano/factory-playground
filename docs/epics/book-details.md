---
format: factory/epic@1
code: BOOK
title: Book details from a catalog
status: architecture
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
| Architecture | current | | |
| Stories | next | | |
| Hand-off | next | | |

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

## Open questions

None.
