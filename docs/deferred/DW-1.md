---
format: factory/deferred@1
id: DW-1
kind: deferred
status: open
found: '#37'
round: 2
where: src/list.js:89
created: 2026-12-10
updated: 2026-12-10
---
# DW-1: importBooks builds a fresh book and drops `details`, so an export a...

## Problem
importBooks builds a fresh book and drops `details`, so an export and import round trip loses them. The spec's Boundaries leave the import to BOOK-06.

## Settles it
BOOK-06 (#35) copies detailsOf(entry) on import.
