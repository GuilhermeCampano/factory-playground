---
format: factory/deferred@1
id: DW-7
kind: deferred
status: open
found: '#43'
round: 2
where: index.html:207-247
created: 2026-12-11
updated: 2026-12-11
---
# DW-7: The panel's stale-answer and open/close logic sits in index.html an...

## Problem
The panel's stale-answer and open/close logic sits in index.html and is exercised only by Playwright, not npm test. This is in line with how the repo wires DOM today.

## Settles it
Moving it into a src/ module with unit tests.
