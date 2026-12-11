---
format: factory/deferred@1
id: DW-5
kind: pre-existing
status: open
found: '#43'
round: 2
where: index.html:204
created: 2026-12-11
updated: 2026-12-11
---
# DW-5: Holding Enter on Try again can auto-repeat onto Skip details once f...

## Problem
Holding Enter on Try again can auto-repeat onto Skip details once focus moves there, which closes the panel. This is N1 from round 1, already posted.

## Settles it
An e.repeat guard on the Skip details click, or accepting it as is.
