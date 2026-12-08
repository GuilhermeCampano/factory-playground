# Filter by read status (read-filter)
Idea: Filter the list: let me switch between All, To read and Read, and remember my choice.
Status: step 3 done (brief). Next: screens.

## Brief
**Problem.** Once the list is longer than a screen, the books I still want to read are mixed in with the ones I've finished. To pick my next book I scroll past everything I've already read.

**Who.** Anyone keeping a reading list in this app (single user, data in localStorage).

**Success.**
- One click switches the list between All, To read and Read.
- The choice survives a reload.
- The status line keeps counting every book, whichever view is shown.
- Books saved without a `read` field show under To read.
- `npm test` and `npm run e2e` cover each of these, and the existing tests still pass.

**In scope.** A three-way filter control above the list, the choice remembered in localStorage, and a message when the chosen view has no books.

**Out of scope.** Search, filtering by rating, a count on each option, filters synced across devices, more than one filter at once.

**Risks.**
- A book added while "Read" is selected would be hidden at once, so it looks lost (handled in Screens).
- Ticking a book in the "To read" view makes it leave that view. That's expected for a filter, and the status line announces the new count.
- The filter has to combine with the coming "Sort by rating" toggle (#7): filter first, then sort.
- #6 and #7 edit the same part of `index.html`, so the page story has to wait for #7 to avoid a merge conflict.
- A bad stored value must not break the page; it falls back to All.
## Screens
## Architecture
## Data and contracts
## Stories

## Decisions (numbered, newest last: question → answer)
The owner delegated every decision for this run; each answer below is the recommended option, taken on their behalf.

1. Go, smaller, or drop? → Go, as described. A one-state "Hide read" checkbox was the cheaper option, but a three-way switch costs about the same and is what was asked for. Worth it once a list is longer than a screen.

## Open questions
