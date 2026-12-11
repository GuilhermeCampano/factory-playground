---
format: factory/deferred@1
id: DW-6
kind: deferred
status: open
found: '#43'
round: 2
where: src/matches.js:34
created: 2026-12-11
updated: 2026-12-11
---
# DW-6: matchName reads match.title unguarded

## Problem
matchName reads match.title unguarded. A catalog doc with no title would give an unnamed button. catalog.js builds the matches, so this does not happen today.

## Settles it
A unit test in src/catalog.js that a title-less doc is dropped, or a guard in matchName.
