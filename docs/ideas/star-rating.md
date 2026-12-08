# Star ratings and sort by rating (star-rating)
Idea: let me give each book a 1–5 star rating and sort the list by it
Status: done. Parent #4; stories #5 → #6 → #7

## Brief
**Problem.** The list remembers what I want to read and what I've read, but not what I thought of it. Once a list grows, I can't see my favourites at a glance.

**Who.** Anyone keeping a reading list in this app (single user, data in localStorage).

**Success.** I can rate any book 1–5 stars in one click, clear it in one click, and switch the list to best-first and back. The rating and the sort choice survive a reload. Books saved before this change still load and show as unrated.

**In scope.** A rating per book, five star buttons on each row, a "Sort by rating" toggle that is remembered.

**Out of scope.** Half stars, reviews or notes, sorting by anything else (title, date), filters, sync.

**Risks.** Old saved books have no `rating` (must read as unrated). Stars take room on narrow phones. Bad stored values (e.g. `7`, `"3"`) must not break the page.

## Screens
One screen, the list.
- **Each row:** checkbox · title · five star buttons · Remove. Filled stars up to the rating. Clicking a star sets that rating; clicking the star equal to the current rating clears it. Each star is a button named "Rate <title> <n> stars" with `aria-pressed`. Any book can be rated, read or not.
- **Above the list:** a "Sort by rating" checkbox. Off: added order (as today). On: highest rating first, unrated books last, ties keep added order. The choice is saved in localStorage.
- **Empty list:** the toggle still shows; nothing else changes.
- **Phone:** the row wraps so the stars sit under the title rather than squeezing it.
- No loading, failed or signed-out states (local data only).

## Data and contracts
- Each book gets an optional `rating`: a whole number 1–5. Missing means unrated. Any other stored value (out of range, not an integer, a string) is treated as unrated.
- The sort choice is stored under its own localStorage key, `sortByRating` (`"1"` on, absent off).
- No API, no money, no sign-in, no infrastructure.

## Stories
1. **Rating and sort logic.** Pure functions in `src/list.js` so the UI stories stay thin.
   - Given a list, when `setRating(list, id, 4)`, then that book has `rating: 4` and the others are unchanged.
   - Given a book rated 4, when `setRating(list, id, null)` (or the same value is cleared), then the book has no `rating`.
   - Given a value outside 1–5 or not a whole number, when `setRating` is called, then the list is unchanged.
   - Given books rated 3, unrated, 5, 3, when `byRating(list)`, then the order is 5, 3, 3 (in added order), unrated; the input list is not changed.
   - Given a stored book with `rating: 7` or `"3"`, when `byRating`, then it is sorted as unrated.
   Depends on: none.
2. **Star buttons on each book.** Rate and clear a book in one click.
   - Given a book, when I click its 4th star, then 4 stars show filled and the rating survives a reload.
   - Given a book rated 4, when I click the 4th star again, then the rating clears.
   - Given a screen reader, when I reach a star, then it reads "Rate <title> <n> stars" and whether it is pressed.
   - Given a phone width, then the title is not squeezed by the stars.
   Depends on: story 1.
3. **Sort by rating toggle.** See favourites first.
   - Given rated and unrated books, when I turn on "Sort by rating", then the list shows highest first, unrated last.
   - Given the toggle is on, when I reload, then it is still on and the list is still sorted.
   - Given the toggle is on, when I turn it off, then the list returns to added order.
   - Given the toggle is on, when I change a rating, then the list re-sorts.
   Depends on: story 1, story 2 (both edit `index.html`; serialising them avoids a merge conflict).

## Decisions (numbered, newest last: question → answer)
1. Go, smaller, or drop? → Go, as described.
2. How does sorting work? → A "Sort by rating" toggle, remembered in localStorage; off keeps added order.
3. How do you set or clear a rating? → Five star buttons per row; click the same star again to clear; any book can be rated.
4. How is the rating stored? → Optional `rating` field (whole number 1–5) on each book; missing means unrated.
5. (Routine, settled) Unrated books go last when sorted; ties keep added order; invalid stored values count as unrated.

6. Story order and first release? → 1 → 2 → 3 as a chain, all three in the first release.
7. Merge the brief before the issues? → No, straight to the issues; the owner merges the brief PR later.

## Open questions
None.
