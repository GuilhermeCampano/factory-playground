---
format: factory/deferred@1
id: DW-8
kind: deferred
status: open
found: '#44'
round: 1
where: e2e/find-details.spec.js:272
created: 2026-12-11
updated: 2026-12-11
---
# DW-8: I wrote and committed the new and changed e2e tests (find-details.s...

## Problem
I wrote and committed the new and changed e2e tests (find-details.spec.js, and the BOOK-03 and BOOK-02 updates) without running them, because the build skill forbids running e2e. Selectors, timing and layout checks such as E5 and I4's innerHTML comparison could still fail in a real browser.

## Settles it
Run `npm run e2e` in the Verifier or CI.
