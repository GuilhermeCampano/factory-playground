---
format: factory/forge@1
code: BOOK
status: decided
verdict: smaller
updated: 2026-12-10
---
# Book details from a catalog: forge

## What exists

- A book is `{ id, title, read, rating? }` in localStorage under `books` (`src/list.js`, `index.html`). A title is
  free text; nothing else is known about the book.
- Each row shows a checkbox, the title, five star buttons and Remove (`index.html`). The page is redrawn from scratch
  on every change and gives focus back to the star that had it.
- The API (`api/handler.js`) answers only `GET /api/health` and `GET /api/version`. Production is GitHub Pages: no API
  runs there, and `scripts/build-site.js` writes those two answers as static files. A new API route would not exist in
  production.
- The page already calls a server and survives its failure: the footer's version fetch stays empty when the API does
  not answer (`e2e/stack.spec.js`).
- No code, doc, issue or earlier epic mentions a catalog, an author, a cover or any third-party service. This is the
  first epic in `docs/epics/`.
- Data rules from earlier briefs (`docs/ideas/star-rating.md`, `docs/ideas/export-import.md`, specs for #5 and #12):
  changes only add fields, a book missing a field still loads, a bad value is treated as unset and left in storage as
  it is. There is no migration mechanism.
- In flight on the same files: Sort by rating toggle (#7) and Export and import logic (#17), both paused, waiting on
  the owner's decision; Filter switch (#13) and Export and Import buttons (#18), open. The export file (`docs/ideas/export-import.md`,
  decisions 6 and 8) writes each book exactly as stored, but the import keeps only `id`, `title`, `read` and `rating`
  and drops every other field.
- Every earlier brief says "nothing is sent over the network", and the review lens `docs/review/dependency-free.md`
  flags a page that loads a script, font or style from another origin. The lens doesn't mention images, but a cover
  loaded from the catalog is close to what it flags.

## The idea

A book on the list is only the words someone typed, so "Dune" could be any of three books and the list is a column of
plain text. The idea: look the title up in a public book catalog and keep what it knows (who wrote it, when it came
out, its cover), so each book on the list is recognisable at a glance. The problem belongs to anyone keeping a list
longer than a screen: anyone whose list runs past one screen has this problem.

## Voices

### The user

- Would I notice it? Yes, the first time I add a book: I pick "Dune, Frank Herbert, 1965" from a few matches and the
  row gains its cover and "Frank Herbert · 1965".
- Would I miss it if it went away? The author line, yes: it tells apart books with the same title and reminds me why I
  added one. The cover is the part that makes the list feel like mine.
- What this voice changed: the details must be visible on the row itself, not behind a click.

### The sceptic

- What is the cheapest version that proves it? New books get author, year and a cover from one free catalog. No
  backfill of the books already on the list, no page counts or descriptions, no editing details by hand.
- What would make it a waste? A catalog's first match for a short title is often the wrong book ("It", "Emma",
  "It" and "Emma" match many books, and "Dune" can return "Dune Messiah"). Wrong details kept silently are worse
  than none. So the reader must choose the match, or
  say "just the title".
- What this voice changed: no automatic first match; the reader picks from a few matches.

### The engineer

- Where does the call go? Production has no API, so the page must call the catalog directly from the browser. The
  catalog must answer cross-origin requests and need no secret key. Open Library does both: `search.json` and its
  cover images send `access-control-allow-origin: *` (checked 2026-12-10). Google Books does not fit: without a key
  it answers 429, a key can't be kept secret in a static page, and its terms forbid keeping copies of results.
- What does it cost to run? Nothing in money. Open Library allows an unidentified client 1 request a second, per IP;
  one lookup per added book is far below that. Cover images fetched by cover id are not rate-limited. A search takes
  about 1 to 2 seconds, and Open Library publishes no uptime guarantee.
- What breaks? The catalog is slow, down, or rate-limited; the reader is offline. Adding a book must never wait on it
  or fail because of it: the book is added with its title first, and details are attached after.
- Stored data changes: `books` gains a details field. Books without it, and lists saved before, must keep working.
  Export and import (#17) will carry it unchanged.
- Covers are images served by the catalog, loaded on every visit for every book with details: the catalog's image
  server sees which books the reader has, each time the list is opened. That is a privacy cost to state, not hide.
- The page is redrawn from scratch on every change, so cover images are rebuilt on every click. Their size must be
  reserved so the list doesn't jump; the browser's cache serves them again.
- What this voice changed: the book is added before any lookup; Open Library is the proposed catalog.
- Tests must never call the real catalog: unit tests take plain data, browser tests answer the catalog's requests
  themselves. The hand-off screenshots start from an empty list, so they call nothing.
- A lookup that failed, or was skipped, would leave the book bare for good. One "Find details" action on any book
  without details, opening the same matches, covers retry, a skipped pick and the books already on the list.
- What this voice changed: a Find details action on rows without details, instead of no backfill.

### The supporter

- "It found the wrong book." → The reader chooses among matches, and can remove the details later, then find them
  again.
- "It found nothing." → Self-published and misspelled titles are not in a catalog. The page says so and keeps the
  title.
- "The covers are blank." → A book with no cover in the catalog, or a cover that fails to load, shows a plain
  placeholder, never a broken image.
- What this voice changed: the empty, failed and no-cover states are part of the scope, each with its copy.

## Weak points

1. Wrong match kept silently → settled: the reader picks the match or keeps just the title, and can remove details
   later (scope; the UX step designs it).
2. Catalog down, slow or rate-limited → settled: the book is added first, a failed lookup loses nothing, the page says
   the catalog didn't answer, and Find details tries again (risk accepted; UX and architecture design it).
3. No API in production → settled: the browser calls the catalog directly. The engineer proposes Open Library; the
   architecture step confirms it and decides how.
4. Stored data change → settled: an optional field, and a book without it, or with one the page can't read, shows no
   details (the architecture step names the fields).
5. Requests to the catalog reveal what the reader reads → question for the PRD: state it as a risk. A server of our
   own between the page and the catalog, to hide those requests, is a non-goal.
6. Books already on the list get nothing → settled: Find details on any row without details.
7. The import planned in #17 drops unknown fields, so details would be lost moving to another browser → question for
   the PRD: details must survive export and import, served by a story that waits on #17.
8. First request to another origin, breaking the "nothing is sent over the network" promise of earlier briefs →
   settled: the network is used only to look a title up and show covers, never to send the list; stated as a risk in
   the PRD, and the dependency-free lens names the two allowed origins.

## Smaller version

When a reader adds a book, the page adds it at once and shows up to five Open Library matches for its title. The
reader picks one, or keeps just the title. A picked match puts the authors, the year first published and a cover on
the row; the reader can remove them later. Any book without details, old or new, has Find details, which opens the
same matches. One catalog, no page counts or descriptions, no editing details by hand, no search as you type.

## Verdict

Smaller (Claude for the owner, recommended): the owner was away and delegated every choice. The smaller version above
proves the idea (do details make the list easier to read?) at the cost of one panel and one stored field, and leaves
nothing that the first release depends on.
