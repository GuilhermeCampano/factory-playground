---
format: factory/deferred@1
id: DW-2
kind: deferred
status: open
found: '#41'
round: 1
where: e2e/book-details-row.spec.js:340
created: 2026-12-10
updated: 2026-12-10
---
# DW-2: P1's 1 s draw budget for 300 rows and 500 ms for rating the last on...

## Problem
P1's 1 s draw budget for 300 rows and 500 ms for rating the last one are wall-clock timings, so the test may flake on a slow CI runner.

## Settles it
Run the e2e suite on CI a few times. If P1 flakes, decide whether to measure with the page's own performance timing instead.
