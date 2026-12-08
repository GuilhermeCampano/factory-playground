# Export and import the reading list (export-import)
Idea: Export my reading list to a JSON file and import it back, so I can move it to another browser.
Status: 4. Screens

## Brief
**Problem.** The list lives only in this browser's localStorage. If someone moves to a new browser or computer, or clears site data, the list is gone and has to be typed in again.

**Who.** Anyone keeping a reading list in this app. It is a single user with local data only, and there is no account to sync through.

**Success.**
- In the old browser, one click on Export saves a `.json` file.
- In the new browser, one click on Import plus choosing that file brings back every book with its title, read state and rating.
- Importing the same file a second time adds nothing.
- A wrong or broken file changes nothing and says so.
- Measured by the e2e round trip: export from one page, import into a fresh page, and the lists match.

**In scope.**
- An Export button that downloads the whole list.
- An Import button that reads a file chosen by the user and merges it into the current list.
- A short message saying how many books were added and skipped, or why the file was refused.

**Out of scope.**
- Live sync, cloud storage and accounts.
- Exporting part of the list.
- Other formats such as CSV or Goodreads.
- Exporting view settings such as the sort toggle or filters.
- Undo for an import.

**Risks.**
- **Wrong file.** Any JSON or non-JSON file must be refused cleanly.
- **Duplicates.** Importing twice, or importing into a list that already has the same books, must not duplicate them.
- **Odd fields.** A hand-edited file may contain bad values, such as `rating: 9` or a missing title.
- **Storage full.** If the browser's storage quota is exceeded, the import must not leave the list half-saved.
- **Shared file.** `index.html` is also being changed by open issues #6, #7 and #13, so the UI story will need to rebase.

## Screens

## Architecture

## Data and contracts

## Stories

## Decisions (numbered, newest last: question → answer)
1. What exists? → Nothing for this yet. The list is one localStorage key, `books`, holding `{ id, title, read, rating? }`. Load and save are inline in `index.html`, and the pure functions are in `src/list.js`. There is no file input, download or validation code. Earlier briefs list sync as out of scope.
2. Go, smaller, or drop? → Go, as described. It is already the small version: one Export button and one Import button that move the whole list as one file. Why: on the day someone switches browser, nothing else gets the list back, and it costs nothing to run. (The owner delegated this; the recommended option was taken.)
3. Does Import replace the list or merge into it? → Merge. Import adds books that aren't already in the list and never removes or changes existing ones. Into an empty browser this gives the same result as replacing, and into a full one nothing can be lost. (Replace was the other option. It is simpler, but a wrong click would wipe the list.)

## Open questions
None yet.
