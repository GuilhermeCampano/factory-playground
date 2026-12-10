---
format: factory/architecture@1
status: current
epics: [BOOK]
updated: 2026-12-10
---
# Reading list architecture

## System

The page keeps the list in the browser and draws it; plain functions in `src/` hold every rule. The API answers only
health and version, and in production those are static files on GitHub Pages. BOOK adds Open Library, called straight
from the page.

```mermaid
flowchart LR
  Page[Page, index.html]:::changed --> List[src/list.js]:::changed
  Page --> Catalog[src/catalog.js]:::new
  Page --> Store[(localStorage books)]:::data
  Catalog --> Search[Open Library search]:::outside
  Page --> Covers[Open Library covers]:::outside
  Page --> API[API, api/handler.js]
  Pages[GitHub Pages: static api/health, api/version]:::outside -.-> API
```

## Data

| Store | Key | Fields | Written by |
| --- | --- | --- | --- |
| localStorage `books` | one key, `books`: an array of books, oldest first, each with a unique `id` | `id`, `title`, `read`, `rating` (1 to 5, absent when unrated), `details` (absent when none, BOOK, AD-2): `{ key, authors, year, coverId }` | the page, through `src/list.js` |

## Contracts

- `GET https://openlibrary.org/search.json?title=<title>&fields=key,title,author_name,first_publish_year,cover_i&limit=5`
  from the page (BOOK, AD-1, AD-3) → `200 { docs: [{ key, title, author_name?, first_publish_year?, cover_i? }] }`.
  `searchCatalog` turns it into `{ kind: 'matches' }` when at least one entry is usable (a `title` and a `key` matching
  `^/works/OL\d+W$`), `{ kind: 'none' }` when `docs` is an empty array or has no usable entry, `{ kind: 'failed' }` for
  an answer that is not 2xx (429 included), a network error, a body that is not JSON or a `docs` that is not an array,
  `{ kind: 'timeout' }` after 8 seconds without an answer, and `{ kind: 'aborted' }` when the page aborts it.
- `GET https://covers.openlibrary.org/b/id/<coverId>-M.jpg?default=false` from the page, an image (BOOK, AD-2). It
  redirects to `archive.org` for the image itself. An unknown id answers `404` (without `default=false` it would be a
  blank `200` image); a failed load shows the placeholder.
- `GET /api/health` → `200 { ok: true }`.
- `GET /api/version` → `200 { sha, builtAt }`, nulls in dev. Any other route is a `404` problem, any other method on a
  known route a `405` problem (`urn:reading-list:problem:<name>`).

## Decisions

### AD-1: The page asks Open Library directly
Status: accepted
Epic: BOOK
Context: Production is static GitHub Pages: no API process runs there, so a lookup through `api/handler.js` would not
exist in production. The catalog must answer a browser on another origin and need no secret.
Decision: The page calls Open Library's `search.json` and loads covers from `covers.openlibrary.org` with `fetch` and
`<img>`, from the reader's browser. The call lives in `src/catalog.js`, which takes `fetch` as an argument.
Options: through our own API (no API in production; would need a new host); Google Books (answers 429 without a key, a
key can't be kept secret in a static page, and its terms forbid keeping copies of results).
Consequences: Each reader's lookups count against Open Library's limit for their own IP (1 request a second for a
client that sends no identifying User-Agent, which a browser can't set); one search per add is far below it. The title
leaves the browser (NFR-1). The no-dependencies check in code review (`docs/review/dependency-free.md`) must allow a
`fetch` to `openlibrary.org` and images from `covers.openlibrary.org`, which redirects to `archive.org`; still no
script, font or style from another origin. If Open Library stops
sending `access-control-allow-origin: *`, lookups fail as `failed` and the list is untouched.
Decided by: Claude for the owner (recommended), 2026-12-10

### AD-2: Details are stored on the book as data, never as addresses
Status: accepted
Epic: BOOK
Context: A picked match must survive reloads, export and import (FR-3, FR-10), and a stored value from a hand-edited
or imported file must never make the page load an image or open a link from anywhere but Open Library (NFR-4).
Decision: A book gains an optional `details: { key, authors, year, coverId }`. `key` is required and matches the
whole of `^/works/OL\d+W$`; `authors` is an array, possibly empty, of at most 10 strings, each 1 to 200 characters
(longer ones and those past the tenth are dropped); `year` is an integer from 1 to 9999; `coverId` a positive integer.
`detailsOf(book)` in `src/list.js` returns the details with only the fields that check out, or `null` when `key` is
missing or malformed; the stored value is not rewritten (NFR-2). `setDetails(list, id, details)` stores what
`detailsOf` returns for them, and passing `null` deletes `details` from the book. The page builds
`https://covers.openlibrary.org/b/id/<coverId>-M.jpg?default=false` and `https://openlibrary.org<key>` from them and
nothing else, and sets every title and author with `textContent`, never as markup.
Options: flat fields on the book (`author`, `year`, `cover`), which mix catalog data with the reader's own and are
harder to clear in one go; storing the cover and link URLs, which an edited file could point anywhere; a separate
store of matches by title, which two books with one title would share and which would need its own clean-up.
Consequences: Export writes `details` as stored, as #17's file contract writes every field. The import planned in #17
drops fields it doesn't know, so it must keep `details` when `detailsOf` returns something for it, storing that
returned value, and drop it otherwise (BOOK-05); a malformed value exported from one browser is therefore cleaned on
the way in. Old books have no `details` and show Find details.
Decided by: Claude for the owner (recommended), 2026-12-10

### AD-3: One search at a time, 8 seconds, late answers dropped
Status: accepted
Epic: BOOK
Context: A search takes 1 to 2 seconds and Open Library publishes no uptime. The reader may add another book, press
Find details elsewhere, skip, or remove the book while a search is out (FR-5, FR-11).
Decision: `searchCatalog(title, { fetch, signal, timeoutMs = 8000 })` resolves to one of `{ kind: 'matches', matches }`,
`{ kind: 'none' }`, `{ kind: 'failed' }`, `{ kind: 'timeout' }` or `{ kind: 'aborted' }`, and never throws or rejects. A match is `{ title, details }`,
with `details` checked as in AD-2; an entry without a usable `key` or `title` is skipped; at most five, in Open
Library's order. The page holds one `AbortController` for the open panel. Opening the panel for another book,
pressing Skip details or Escape, or removing the book aborts that controller's search, and the page ignores an
`aborted` result and any result for a book that is no longer the panel's.
Options: no time limit (a spinner that can last forever); retrying by itself (risks Open Library's rate limit); caching
answers by title (more state, for a search the reader makes once per book).
Consequences: Try again is the only retry, one search per press. A slow answer that arrives after 8 seconds is dropped
even if it was good.
Decided by: Claude for the owner (recommended), 2026-12-10

```mermaid
sequenceDiagram
  participant R as Reader
  participant P as Page
  participant C as src/catalog.js
  participant OL as Open Library
  R->>P: Add "Dune"
  P->>P: addBook, save, open panel for the new id (abort any earlier search)
  P->>C: searchCatalog("Dune", { signal })
  C->>OL: GET search.json?title=Dune&limit=5
  OL-->>C: docs
  C-->>P: { kind: 'matches', matches }
  P->>P: still this book's panel? show matches : ignore
  R->>P: pick a match
  P->>P: setDetails, save, close panel
```

### AD-4: Tests never call Open Library
Status: accepted
Epic: BOOK
Context: CI runs on every pull request. A real catalog makes tests slow and flaky, and repeated runs are the kind of
traffic Open Library asks clients not to send.
Decision: Unit tests pass `searchCatalog` a fake `fetch`. Browser tests answer `https://openlibrary.org/**` and
`https://covers.openlibrary.org/**` themselves with Playwright's `page.route`, from fixtures in `e2e/`, and fail if any
request to either origin goes unanswered by a route.
Options: call the real catalog (flaky, rate-limited, unkind to Open Library); a local fake catalog server (a third
service to start for a few canned answers).
Consequences: Fixtures can drift from Open Library's real answer; `searchCatalog` reads the answer defensively so a
change shows up as `none`, `failed` or missing fields, never as a crash. The hand-off screenshots
(`scripts/screens.js`) seed a list with details and answer cover requests from the same fixtures, so the pull request
shows the new rows without calling Open Library.
Decided by: Claude for the owner (recommended), 2026-12-10
