---
format: factory/epic@1
code: BOOK
title: Book details from a catalog
status: prd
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
| PRD | current | | |
| UX | next | | |
| Mockups | next | | |
| Architecture | next | | |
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

## Open questions

None.
