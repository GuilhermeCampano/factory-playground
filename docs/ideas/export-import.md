# Export and import the reading list (export-import)
Idea: Export my reading list to a JSON file and import it back, so I can move it to another browser.
Status: 3. Brief

## Brief

## Screens

## Architecture

## Data and contracts

## Stories

## Decisions (numbered, newest last: question → answer)
1. What exists? → Nothing for this yet. The list is one localStorage key, `books`, holding `{ id, title, read, rating? }`. Load and save are inline in `index.html`, and the pure functions are in `src/list.js`. There is no file input, download or validation code. Earlier briefs list sync as out of scope.
2. Go, smaller, or drop? → Go, as described. It is already the small version: one Export button and one Import button that move the whole list as one file. Why: on the day someone switches browser, nothing else gets the list back, and it costs nothing to run. (The owner delegated this; the recommended option was taken.)

## Open questions
None yet.
