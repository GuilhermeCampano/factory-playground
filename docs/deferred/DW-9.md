---
format: factory/deferred@1
id: DW-9
kind: deferred
status: open
found: '#44'
round: 2
where: index.html:dismiss/focusAfterClose and clear.onclick
created: 2026-12-11
updated: 2026-12-11
---
# DW-9: Holding Enter on Skip details, a match or Clear details sends the k...

## Problem
Holding Enter on Skip details, a match or Clear details sends the key repeat to the new focus target (Find details or the View link). That reopens the panel and sends a second search, or opens the link in a new tab. Same class as DW-5, but reachable from more controls. Not run in a browser.

## Settles it
The owner chooses between an e.repeat guard and accepting it, together with DW-5; or a browser check of key-repeat on the new focus target.
