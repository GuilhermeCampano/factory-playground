---
format: factory/deferred@1
id: DW-3
kind: deferred
status: open
found: '#41'
round: 4
where: e2e/book-details-row.spec.js:561
created: 2026-12-10
updated: 2026-12-10
---
# DW-3: P1's 1 s draw budget for 300 rows and 500 ms for rating the last on...

## Problem
P1's 1 s draw budget for 300 rows and 500 ms for rating the last one are wall-clock timings, so the test may flake on a slow CI runner (existing DW-2; round 3 moved the clock into the page but did not remove the flake risk).

## Settles it
Run the e2e suite on CI a few times and widen the budgets or drop them if it flakes.
