---
format: factory/spec@1
issue: '#17'
title: Export and import logic
impact: high
impact_reason: 'It sets up a new file contract (`{ "version": 1, "books": [...] }`) that other browsers will read, and it decides which data story #18 writes into the stored `books` key (a data write). This slice adds only pure functions. It writes nothing to storage and does not change the page.'
status: done
baseline: 'd4eb88e'
review_round: 0
updated: 2026-12-10
---
# Export and import logic (#17)

## Why
The list lives only in one browser's localStorage. Moving it to another browser needs a file format, and rules for reading untrusted files and merging them into a list. Those rules need one tested place, so the page story (#18) stays thin.

## What changes
`src/list.js` gains three pure functions. `exportBooks(list)` returns the file text. `importBooks(list, text)` returns `{ list, added, duplicates, unreadable }`, or `null` when the file is refused. `importMessage(result)` returns the status-line copy. Unit tests in `src/list.test.js` cover them, and nothing calls them yet.

## Boundaries
- Always: follow the brief's "Data and contracts" in `docs/ideas/export-import.md`. Its decisions 6 to 8 are the owner's.
- Always: the functions are pure. They never mutate the input list or its books, and they never read or write localStorage, the DOM or the clock beyond what `addBook` already uses for ids.
- Always: merging never changes or removes a book that is already in the list. A different `read` or `rating` in the file is ignored.
- Always: a refused file returns `null`. It never returns a partial result.
- Always: no dependencies.
- Never: touch `index.html`, buttons, downloads, file pickers or the storage-full message. Those belong to #18.
- Never: export view settings such as the sort or the filter. Never support other formats such as CSV.
- Never: change `addBook`, `ratingOf` or the stored shape `{ id, title, read, rating? }`.

## Acceptance criteria
- AC1 Given a list with a rated and an unrated book, when `exportBooks(list)` runs, then it returns JSON pretty-printed with 2 spaces, in the form `{ "version": 1, "books": [...] }`, with each book exactly as stored (the unrated book has no `rating` key).
- AC2 Given an empty list, when `importBooks([], exportBooks(books))` runs, then the result list deep-equals `books`, `added` is `books.length`, and `duplicates` and `unreadable` are 0.
- AC3 Given text that is not JSON, a bare array, `null`, an object without `books`, `books` that is not an array, or a `version` other than the number `1`, when `importBooks` runs, then it returns `null`.
- AC4 Given a file with one book whose id is already in the list, and one whose title matches a listed title in a different case or with extra spaces around it, when `importBooks` runs, then both are skipped, `duplicates` is 2, and the existing books deep-equal what they were before.
- AC5 Given a file listing the same title twice, or the same id twice, when it is imported into an empty list, then only the first entry is added and the second counts in `duplicates`.
- AC6 Given entries with an empty or whitespace-only title, a non-string title, or an entry that is not an object (`null`, a number, a string or an array), when `importBooks` runs, then they are skipped and counted in `unreadable`.
- AC7 Given an entry `{ title: " Emma ", rating: 9, read: "yes", extra: 1 }` with no id, when `importBooks` runs, then it is added as `{ id: <fresh>, title: "Emma", read: false }`, with no `rating` key and no `extra` key.
- AC8 Given any import, when `importBooks` runs, then the input list and its books are not mutated, and the new books follow the existing ones in the file's order.
- AC9 Given results, when `importMessage` runs, then it returns:
  - "Added 3 books." or "Added 1 book."
  - "No new books in that file." when `added` is 0.
  - " 2 already in your list." and then " 1 couldn't be read." appended, each only when its count is above 0.
  - "That file isn't a reading list export. Nothing changed." for `null`.

## Code map
- `src/list.js` holds the pure list helpers. It gains `exportBooks`, `importBooks` and `importMessage`, and reuses `ratingOf` and the id recipe from `addBook`.
- `src/list.test.js` holds the unit tests for the helpers.
- `docs/ideas/export-import.md` is the brief, the source of the format and the merge rules. Read it only; do not edit it.

## Tasks
- [x] 1 `src/list.js`: make three changes. (1) Pull the id recipe in `addBook` into a small private `newId()`, without changing how `addBook` behaves. (2) Add `exportBooks(list)`, which returns `JSON.stringify({ version: 1, books: list }, null, 2)`. (3) Add `importBooks(list, text)`, which refuses the file per AC3, then takes each entry in order: it cleans the entry per AC6 and AC7, checks for a duplicate against ids and normalised titles (`trim().toLowerCase()`) of the list as it grows, and appends the book. A fresh id is regenerated until it is unused in the growing list. Also add `importMessage(result)` per AC9. This keeps one source of truth for the brief's rules.
- [x] 2 `src/list.test.js`: add one unit test for each H, F, E, I and P row below, named by its row id like the existing tests. This proves the contract without a browser.

## QA matrix
- [ ] H1 `exportBooks` on `[{id:'a',title:'Dune',read:true,rating:5},{id:'b',title:'Emma',read:false}]` → the text equals `JSON.stringify({version:1,books:list},null,2)`, it parses back deep-equal, and book `b` has no `rating` key (check: unit)
- [ ] H2 Round trip: `importBooks([], exportBooks(books))` with 3 books (rated, unrated, read) → the list deep-equals `books` with the same ids, `added` 3, `duplicates` 0, `unreadable` 0 (check: unit)
- [ ] H3 Import a file of 2 new books into a list of 2 → 4 books: the 2 originals first and unchanged, then the new ones in file order (check: unit)
- [ ] H4 `importMessage` on `{added:3,duplicates:0,unreadable:0}` → "Added 3 books." On `added:1` → "Added 1 book." On `{added:0,duplicates:3,unreadable:0}` → "No new books in that file. 3 already in your list." On `{added:2,duplicates:2,unreadable:1}` → "Added 2 books. 2 already in your list. 1 couldn't be read." On `null` → "That file isn't a reading list export. Nothing changed." (check: unit)
- [ ] W1 n/a: these are pure functions. The app has one local user and no accounts or roles.
- [ ] F1 `importBooks` returns `null` for `''`, `'not json'`, `'{'`, `'[]'`, `'null'`, `'42'`, `'"text"'`, `'{}'`, `'{"version":1}'`, `'{"version":1,"books":{}}'`, `'{"version":2,"books":[]}'`, `'{"version":"1","books":[]}'`, and `'{"books":[]}'` (check: unit)
- [ ] F2 Unreadable entries `{title:''}`, `{title:'   '}`, `{title:42}`, `{}`, `null`, `7`, `'Dune'` and `[]` → none are added, and `unreadable` is 8 (check: unit)
- [ ] F3 An entry with `rating` of `9`, `0`, `2.5`, `"3"` or `null` → added with no `rating` key. An entry with `rating: 4` → keeps `4` (check: unit)
- [ ] F4 An entry with `read` of `"yes"`, `1`, `"true"` or a missing value → `read: false`. Only `read: true` gives `true` (check: unit)
- [ ] F5 An entry with id `''`, `42`, `null` or no id → it gets a fresh non-empty string id that is not in the list. An entry with id `"x1"` keeps `"x1"` (check: unit)
- [ ] F6 An entry with extra fields (`extra`, `author`, `__proto__`) → the stored book has only `id`, `title`, `read` and maybe `rating`, and `Object.prototype` is not polluted (check: unit)
- [ ] F7 A duplicate by id where the file's title, `read` and `rating` all differ → it is skipped, and the existing book is unchanged (check: unit)
- [ ] F8 A duplicate by title: the list has "Dune" and the file has "  dUNE " with another id → it is skipped and counted in `duplicates` (check: unit)
- [ ] F9 `importBooks` with a non-string `text` (`undefined`, `null`) → `null`, with no throw (check: unit)
- [ ] E1 `exportBooks([])` → `{ "version": 1, "books": [] }` pretty-printed, and importing it returns `added` 0 and the message "No new books in that file." (check: unit)
- [ ] E2 `importBooks(list, '{"version":1,"books":[]}')` → the list deep-equals the input, and all counts are 0 (check: unit)
- [ ] E3 The same title twice in one file, and the same id twice in one file → only the first of each is added, and each repeat counts in `duplicates` (check: unit)
- [ ] E4 Titles with inner spaces are kept as typed: "The  Hobbit" and "The Hobbit" are not duplicates. Non-ASCII titles such as "Émile" and "émile" are duplicates (check: unit)
- [ ] E5 A very long title (10,000 characters) and titles with quotes, emoji or `<script>` → they export and import back unchanged as text (check: unit)
- [ ] E6 Text with a leading UTF-8 BOM (`﻿{...}`) → it is accepted like the same text without the BOM (check: unit)
- [ ] E7 An existing list holding a stored book with a bad rating (`rating: 7`) → `exportBooks` writes it as stored. On re-import that book is a duplicate, so nothing changes (check: unit)
- [ ] E8 Counts are 0 or 1: "1 already in your list." and "1 couldn't be read." Counts of 0 are left out of the message (check: unit)
- [ ] I1 Import the same file twice in a row (feed the first result list into the second call) → the second call returns `added` 0, `duplicates` equal to the file length, and a list deep-equal to the first result (check: unit)
- [ ] I2 Purity: freeze the input list and its books (`Object.freeze`), then run `importBooks` and `exportBooks` → no throw, and the inputs deep-equal a copy taken before (check: unit)
- [ ] I3 A refused file → `null`, and the input list is untouched (check: unit)
- [ ] A1 The copy matches the brief character for character: a straight apostrophe in "isn't" and "couldn't", one space between sentences, singular "book" only when `added` is 1 (check: unit)
- [ ] A2 n/a for screen readers and locale: there is no UI in this slice, the app is English-only, and the `role="status"` line belongs to #18.
- [ ] P1 Import a 1,000-book file into a 1,000-book list where half are duplicates → correct counts and order, in under 100 ms (check: unit)
- [ ] P2 Import 1,000 books with no ids → all 1,000 ids are unique (check: unit)

## Verification
- `npm test` → all unit tests pass, both the existing ones and the new H, F, E, I, A1 and P tests.
- `npm run e2e` → the existing `status-line.spec.js` and `star-rating.spec.js` still pass. The page is untouched, so this only guards against a regression in `addBook`.

## Assumptions
- "Exactly as stored" (issue AC1) means `exportBooks` does not clean the stored books. A stored bad value such as `rating: 7` is written as it is, and import drops it. This follows #5's rule that the helpers never rewrite stored data.
- `version` must be the number `1`. The string `"1"` is refused.
- A fresh id that collides with one already in the growing list is regenerated. With the `addBook` recipe (4 random base-36 characters), 1,000 ids made in the same millisecond collide often enough to matter.
- Title matching uses `trim().toLowerCase()`. It does not collapse inner spaces or apply Unicode normalisation (NFC and NFD forms count as different), which keeps the brief's "ignoring case and surrounding spaces" literal.
- A leading BOM is stripped before parsing. Browsers' `file.text()` already strips it, so this only matters for other callers, and it is a one-line guard.
- `importBooks` also returns `null` (not a throw) when `text` is not a string.
- The storage-full message ("Couldn't save: …") is not part of `importMessage`. It is the page's, in #18, because it depends on `setItem` failing.
