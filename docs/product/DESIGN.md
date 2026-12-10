---
format: factory/design@1
status: current
epics: [BOOK]
updated: 2026-12-10
---
# Reading list design

## Principles

- Warm paper, dark ink, one accent: the page looks like a notebook, not a dashboard.
- The book's title is always the loudest thing on its row; details sit under it, smaller and quieter.
- One column on every width; the phone and the desktop show the same page, the phone wraps.
- Nothing jumps: anything that loads late (a cover, the matches) has its space reserved.
- Plain controls: native buttons, checkboxes and links, styled lightly, never replaced.

## Tokens

The page has no custom properties yet: the values live inline in `index.html`'s `<style>`. A story that adds a
colour reuses one of these values.

| Token | Value | In code |
| --- | --- | --- |
| Paper | #f6f5f2 | `body` background |
| Card | #fff | `li`, `button` background |
| Ink | #1d1c1a | `body` colour |
| Muted | #6b675f | read titles, unfilled stars, the footer, details lines |
| Line | #c9c6bf | input and button borders |
| Accent | #b45309 | filled stars |
| Focus | #1d4ed8 | 2 px focus outline |
| Cover placeholder | #e7e3da | the box shown where a cover is missing (BOOK) |
| Body | 16/24 system-ui | `body` |
| Small | 13/18 system-ui | details lines, the footer, the matches' notes |
| Heading | 28 px | `h1` |
| Space | 2, 8, 10, 12, 16, 20, 32 px | gaps and paddings |
| Radius | 6 (star, cover), 8 (input, button), 10 (row, panel) px | |

## Layout

One centred column, at most 560 px wide, 20 px side padding, 32 px top. Below 480 px a row wraps: the stars move to a
line of their own and Remove follows the title. Covers keep their 40×60 box at every width.

## Components

### Book row
A white card per book: read checkbox, cover (40×60, BOOK), a title block (the title, and under it the details line or
the Find details button, BOOK), five star buttons, Remove. Variants: with details, without details, read (title struck
through, muted). Built in `index.html`'s `render()`.

### Cover (BOOK)
A 40×60 image with a 6 px radius, `alt=""` (the title beside it names the book), `loading="lazy"`, its size fixed
in markup so nothing moves while it loads. Variant: placeholder, a Cover-placeholder box shown when the book has no
cover or the image fails to load. The matches use the same component at 32×48.

### Details line (BOOK)
Two short lines under the title. The first is Small Muted text: the authors and the year first published, joined by
" · "; authors past the second read "and 3 more", and a part the catalog lacks is left out with its separator. The
second holds two text buttons with a 16 px gap: the link "View on Open Library" and "Clear details". On a row without
details the second line holds Find details alone.

### Text button (BOOK)
A button that looks like a link: no border or background, underlined, Small type, Ink colour, with the Focus outline.
At least 24×24 px. Used for Find details, View on Open Library, Clear details, Try again and Skip details, which are
quieter than Add and Remove.

### Matches panel (BOOK)
A white card with a 10 px radius under the Add form, 12 px padding. A heading line ("Matches for “Dune” from Open
Library"), a status line in Small Muted type, then up to five match buttons, then the panel's text buttons. A match button is
the full width of the panel: a 32×48 cover, the title on one line, the authors and year under it in Small Muted type.

## Screens

### Reading list
The heading, the Add form, the Matches panel when open, the left-to-read line, the book rows, the version footer.
Mockups: [Book details mockups](../epics/book-details/mockups/index.html).

### Book matches
The Matches panel, open under the Add form. Mockups:
[Book details mockups](../epics/book-details/mockups/index.html).

## Rules

- UX-1 A cover never shows a broken image: a missing or failed cover shows the placeholder in the same 40×60 box.
  (BOOK)
- UX-2 A cover is decorative (`alt=""`); the title next to it is what a screen reader reads. (BOOK)
- UX-3 The title stays the largest text on a row; details are Small and Muted and never wrap above the title. (BOOK)
- UX-8 Clear details never sits next to Remove: it is on the details' own line, under the title. (BOOK)
