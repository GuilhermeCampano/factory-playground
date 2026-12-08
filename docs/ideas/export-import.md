# Export and import the reading list (export-import)
Idea: Export my reading list to a JSON file and import it back, so I can move it to another browser.
Status: 7. Stories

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
One screen, the list. The options were described in words, without mockups (the owner asked for this).

The options were:
- **A. Two buttons in a row under the list, with a status line.** This is the one chosen.
- **B. The two buttons next to the heading.**
- **C. A collapsed "Move your list" section.**

**Chosen: A.**
- **Below the list:** a row with an "Export list" button and an "Import list" button. Import is a button that opens the browser's file picker, limited to `.json` files.
- **Under the row:** a status line, `<p id="transfer" role="status">`, that is empty until an import runs.

**Export**
- Clicking Export downloads `reading-list-YYYY-MM-DD.json`, dated with the local date.
- No message is shown, because the browser shows the download itself.

**Import**
- After a file is chosen, the list re-renders with the new books added at the end, in the file's order.
- The status line says what happened:
  - "Added 3 books." (or "Added 1 book.")
  - When some were skipped, this is added: "2 already in your list." and/or "1 couldn't be read."
  - When nothing is new: "No new books in that file." followed by the skipped counts.
  - Choosing the same file again runs the import again. The file input is reset after each import.

**States**
- **Empty list.** Export is disabled, because an empty file is no use. Import works as usual, and this is the common case in a new browser.
- **Loading.** None. The file is local and reads instantly.
- **Failed.** If the file is not JSON or not an export, the line says "That file isn't a reading list export. Nothing changed." and the list stays as it was.
- **At a limit.** If saving fails because storage is full, the line says "Couldn't save: this browser's storage is full. Nothing changed." The list in memory and on screen goes back to what it was before the import.
- **Signed out.** Not applicable, because the data is local only.
- **Phone.** The two buttons sit side by side and wrap if the screen is too narrow. The status line wraps long text.
- **Desktop.** Same as phone, within the 560px column.
- **Accessibility.**
  - Both buttons are real `<button>`s with visible text.
  - The file input is hidden and opened by the Import button.
  - The status line is `role="status"`, so screen readers announce the result.

## Architecture
Skipped. The change stays inside the one front end and adds no new parts or server:
- Pure functions in `src/list.js`.
- Wiring in `index.html`, using the browser's own download (a Blob plus `<a download>`) and file picker (`<input type="file">` with `file.text()`).

## Data and contracts
**The export file** (new contract)
- Format:
  ```json
  { "version": 1, "books": [ { "id": "lq3k9x2abc", "title": "Dune", "read": true, "rating": 5 } ] }
  ```
- Each book is written exactly as stored: `id`, `title`, `read`, and `rating` only when the book is rated.
- The file is UTF-8 JSON, pretty-printed with 2-space indents, so it is readable and can be edited by hand.
- Only the books are exported. View settings, such as the `sortByRating` toggle or a filter, are not.

**Refusing a file.** The whole file is refused, and nothing changes, unless all of these hold:
- it parses as JSON;
- it is an object;
- `version` is `1`;
- `books` is an array.

**Reading each entry**
- **Title.** It must be a string that is not empty after trimming, or the entry counts as unreadable. The trimmed title is the one stored.
- **Read.** `read` is `true` only if it is exactly `true`; anything else is `false`.
- **Rating.** Kept only if `ratingOf` accepts it (a whole number from 1 to 5). Any other value is dropped, so the book is unrated.
- **Id.** Kept if it is a non-empty string. Otherwise the book gets a fresh id, made the same way as in `addBook`.
- **Other fields.** Unknown fields are dropped.

**Merging**
- An entry is skipped as "already in your list" if its `id` matches a book already in the list, or its title matches one ignoring case and surrounding spaces.
- This check runs against the list as it grows, so duplicates inside the file are skipped too.
- Existing books are never changed. A different read state or rating in the file is ignored.
- New books are added at the end, in the file's order.

**Storage**
- The merged list is saved to the same `books` key, so localStorage itself is unchanged.
- If `setItem` throws, for example because the quota is exceeded, the page keeps the list it had before the import.

**Privacy and cost**
- The file holds only titles, read states and ratings.
- Nothing is sent over the network. The file goes wherever the user moves it.
- There is no API, sign-in, money or infrastructure involved.

## Stories

## Decisions (numbered, newest last: question → answer)
1. What exists? → Nothing for this yet. The list is one localStorage key, `books`, holding `{ id, title, read, rating? }`. Load and save are inline in `index.html`, and the pure functions are in `src/list.js`. There is no file input, download or validation code. Earlier briefs list sync as out of scope.
2. Go, smaller, or drop? → Go, as described. It is already the small version: one Export button and one Import button that move the whole list as one file. Why: on the day someone switches browser, nothing else gets the list back, and it costs nothing to run. (The owner delegated this; the recommended option was taken.)
3. Does Import replace the list or merge into it? → Merge. Import adds books that aren't already in the list and never removes or changes existing ones. Into an empty browser this gives the same result as replacing, and into a full one nothing can be lost. (Replace was the other option. It is simpler, but a wrong click would wipe the list.)
4. Where do Export and Import sit? → Option A: two buttons in a row under the list, with a status line beneath them. They are used rarely, so they stay out of the way of Add. (B, next to the heading, and C, a collapsed section, were the others.)
5. (Routine, settled)
   - Export is disabled when the list is empty.
   - The file name is `reading-list-YYYY-MM-DD.json`.
   - Export shows no message.
   - Import messages give the counts of books added, already in the list and unreadable.
   - Refused files and storage-full errors leave the list unchanged.
6. What is the export file format? → `{ "version": 1, "books": [...] }`, with books written exactly as stored. Not a bare array, because any random JSON array would pass as one, and the version number lets a later format still read old files. Only books are exported, not view settings. (This is a data decision, taken under the owner's delegation.)
7. How does Import decide a book is already in the list? → Skip the entry when its id matches a book in the list, or its title matches one ignoring case. Existing books are never changed. Matching on id alone would duplicate books that were typed by hand in both browsers. Cost: two different books with the same title can't both come in through an import, and the second can be added by hand. (This is a data decision, taken under the owner's delegation.)
8. How are bad entries in an accepted file handled? → An entry without a usable title counts as unreadable and is skipped. A bad rating is dropped. A bad or missing id is replaced with a fresh one. `read` is `true` only when it is exactly `true`. (This is a data decision, taken under the owner's delegation.)

## Open questions
None yet.
