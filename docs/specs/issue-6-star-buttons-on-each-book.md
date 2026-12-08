# Star buttons on each book (#6)

Impact: high. Each click writes a `rating` into the stored `books` data in localStorage (a data write). Old and bad stored values must keep loading.

## Why
`ratingOf` and `setRating` exist since #5, but nothing on the page uses them yet. There is no way to rate a book. This story adds the five star buttons the brief (`docs/ideas/star-rating.md`) describes, so a book can be rated or cleared in one click.

## What changes
`index.html` draws five star buttons on each row, between the title and Remove. Clicking star n sets the rating to n, or clears it when the book is already rated n. Then the list is saved as it is today. CSS makes the stars wrap under the title on narrow screens. A new Playwright file, `e2e/star-rating.spec.js`, proves it in a browser.

## Boundaries
- Always: the click rule is `setRating(list, id, ratingOf(book) === n ? null : n)`, then the existing `save()`. The page uses `ratingOf` to decide what is filled and never reads `book.rating` directly.
- Always: books with no `rating`, or with a bad stored one (`7`, `"3"`, `2.5`, `null`), load without errors and show as unrated. Clicking a star on them stores a valid number.
- Always: any book can be rated, read or not. Rating a book never changes its `read` state, its title or the order of the list.
- Always: titles reach the page only through `textContent` and `aria-label`, never as HTML.
- Always: filled and empty stars differ in shape (such as ★ and ☆), not only in colour.
- Always: the existing rows keep working. That covers the checkbox, the Remove button, the `Read <title>` and `Remove <title>` labels, and the "left to read" line. `e2e/status-line.spec.js` still passes.
- Never: change `src/list.js`. The logic from #5 is complete.
- Never: build the sort toggle (#7), half stars, a hover preview, reviews, or cross-tab sync.
- Never: add a runtime dependency.

## Acceptance criteria
- AC1 Given a book, when I click its 4th star, then stars 1–4 show filled and 5 empty, the stored book has `rating: 4`, and after a reload it still shows 4 filled.
- AC2 Given a book rated 4, when I click the 4th star again, then all five stars show empty, and the stored book has no `rating` key, including after a reload.
- AC3 Given a book rated 4, when I click its 2nd star, then it is rated 2.
- AC4 Given a screen reader, when I reach a star, then the button's name is "Rate <title> <n> stars" ("Rate <title> 1 star" for the first one) and it has `aria-pressed`. Only the star equal to the current rating is `aria-pressed="true"`, and all five are `"false"` on an unrated book.
- AC5 Given a keyboard user, when I Tab to a star and press Enter or Space, then the rating changes and focus stays on that same star after the list redraws.
- AC6 Given a viewport 480px wide or narrower, then the five stars sit on their own line below the title, the title keeps the width of the first line (beside the checkbox and Remove), and nothing scrolls sideways at 320px. On wider screens, the stars sit on the same line as the title.

## Code map
- `index.html` – the page. `render()` builds each row, and `save()` writes `books` to localStorage. It gains the star buttons, the click rule, focus restore and the CSS for the stars and the wrapping.
- `src/list.js` – `ratingOf` and `setRating` from #5, used as they are (read only).
- `e2e/star-rating.spec.js` – new browser tests for this story.
- `e2e/status-line.spec.js` – existing tests that must keep passing. The `seed` and `add` helpers there are the pattern to copy.

## Tasks
- [ ] 1 `index.html` – import `ratingOf` and `setRating`. In `render()`, add a container with five `<button type="button">` stars to each row, between the title and Remove. Each star shows ★ when n ≤ `ratingOf(b)` and ☆ otherwise. It has the `aria-label` from AC4, `aria-pressed` set to `n === ratingOf(b)`, and on click the rule from Boundaries. After the redraw, put focus back on the star with the same book id and n if a star had focus. – AC1–AC5.
- [ ] 2 `index.html` (CSS) – style the stars as compact buttons: at least 24×24 CSS px each, a visible focus ring, and filled and empty colours with at least 3:1 contrast against the white row. Keep the existing `li span` rules aimed at the title only: the star container must not be a `<span>`, or it gets `flex: 1` and the line-through. Give the title `min-width: 0` and `overflow-wrap: anywhere`. At `max-width: 480px`, wrap the row so the stars take their own line under the title, with the checkbox, title and Remove on the first line. – AC6, and the long-title row E3.
- [ ] 3 `e2e/star-rating.spec.js` – one Playwright test per `e2e` row in the QA matrix, named by row id, as in `status-line.spec.js`. – Proves the story in a real browser.

## QA matrix
- [ ] H1 Click Dune's 4th star → stars 1–4 show ★ and 5 shows ☆, `localStorage.books` has Dune with `rating: 4`, and after a reload it still shows 4 filled (check: e2e)
- [ ] H2 Dune rated 4, click its 4th star → all ☆, the stored Dune has no `rating` key, and after a reload it is still unrated (check: e2e)
- [ ] H3 Dune rated 4, click its 2nd star → 2 filled, stored `rating: 2` (check: e2e)
- [ ] H4 Each star's accessible name is "Rate Dune 1 star", then "Rate Dune 2 stars" through "Rate Dune 5 stars". On a book rated 3, only star 3 has `aria-pressed="true"`, and on an unrated book all five are `"false"` (check: e2e)
- [ ] H5 Viewport 375×740 with a long-ish title ("The Left Hand of Darkness") → the stars' container top is at or below the title's bottom, and no star shares the title's line. Screenshot attached (check: screenshot)
- [ ] H6 Desktop width (1280) → the checkbox, title, stars and Remove sit on one line (check: screenshot)
- [ ] W1 n/a: one local user. There is no sign-in, role or session.
- [ ] F1 Stored books with no `rating`, `rating: 7`, `rating: "3"`, `rating: 2.5` or `rating: null` → the page loads with no `pageerror`, and each shows 5 ☆ and no pressed star (check: e2e)
- [ ] F2 A stored book with `rating: "3"`, click its 3rd star → it stores the number `3` and shows 3 filled. This sets rather than clears, because `"3"` counts as unrated (check: e2e)
- [ ] F3 A title with HTML and quotes (`<b>"Hi"</b> & co`) → it shows as literal text, the star names read "Rate <b>"Hi"</b> & co 2 stars", and no element is injected (check: e2e)
- [ ] F4 Rate one of two books → the other book's stored data is unchanged, and the "left to read" line is unchanged (check: e2e)
- [ ] E1 No books → no star buttons and no errors. The list and the line behave as before (check: e2e)
- [ ] E2 A read book (struck through) → it can be rated, stays read, and the stars are not struck through (check: e2e)
- [ ] E3 A 200-character title with no spaces at 320px wide → the title wraps inside the row, the page has no sideways scroll (`scrollWidth <= clientWidth`), and the stars sit below it (check: e2e)
- [ ] E4 Two books with the same title → each row's stars rate only their own book, so ids are not mixed up (check: e2e)
- [ ] E5 Add a new book after rating others → it appears unrated, and the ratings of the other books stay (check: e2e)
- [ ] E6 Remove a rated book → the others keep their ratings (check: e2e)
- [ ] I1 Click the same star twice quickly → it ends unrated. Click it three times → it ends rated. The stored value always matches what is shown (check: e2e)
- [ ] I2 Rate, reload, then click the same star → it clears. The rule works from the stored value, not from in-memory state (check: e2e)
- [ ] I3 n/a: two tabs. There is no cross-tab sync (out of scope in the brief), so the last save wins, as it does for the checkbox and Remove today.
- [ ] A1 Keyboard only: Tab reaches each star in order 1–5 between the title's checkbox and Remove. Enter and Space each set the rating, and focus stays on the same star after the redraw (check: e2e)
- [ ] A2 Each star shows a visible focus ring and is at least 24×24 CSS px (check: e2e for the size, screenshot for the ring)
- [ ] A3 Filled and empty stars differ by shape, and both colours have at least 3:1 contrast against `#fff` (check: screenshot)
- [ ] A4 n/a for locale: the app is English-only, with no translation. Long titles in names are covered by E3.
- [ ] P1 500 stored books → the page loads with 2,500 star buttons. Rating the last book shows the new state within 500 ms of the click (check: e2e)

## Verification
- `npm test` → all unit tests pass. They are unchanged, since `src/list.js` is not touched.
- `npm run e2e` → `status-line.spec.js` and the new `star-rating.spec.js` both pass.
- `PORT=5190 npm run dev`, then open `http://localhost:5190` at 375px and 1280px wide → screenshots for H5, H6, A2 and A3.

## Assumptions
- Only the star equal to the current rating is `aria-pressed="true"`, not every filled star. Pressing a pressed button un-presses it, which is exactly the clear rule, and a reader hears one pressed star, which is the rating. This answers the question "Which stars are pressed?".
- The first star reads "Rate <title> 1 star", not "1 stars". The issue's "<n> stars" is read as a pattern, not literal copy. This answers the question "Singular for one star?".
- "Phone width" means a viewport of 480px or less. The planner chose this.
- The click rule stays in `index.html`, as the #5 spec decided ("clearing … is the page's job"). No new helper goes into `src/list.js`.
- Focus stays on the clicked star after the redraw. The issue does not name it, but without it every keyboard rating drops focus to the page.
