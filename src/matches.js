// The Book matches panel's words (BOOK-04), as plain functions; index.html only draws them.
import { detailsLine } from './list.js';

const LIMIT = 5;

// "Matches for “Dune” from Open Library": the heading in every state, loading included (UX-6).
export function matchesHeading(title) {
  return `Matches for “${title}” from Open Library`;
}

// What the panel shows for a searchCatalog result, or for loading (null, undefined or { kind: 'loading' }):
// { status, tryAgain, matches }. `aborted` is never drawn, so it returns null.
// opener: 'add' (the default) or 'find' (BOOK-05's Find details), which only changes the `none` copy.
export function panelState(title, result, opener = 'add') {
  const kind = result?.kind ?? 'loading';
  if (kind === 'loading') return { status: 'Looking up…', tryAgain: false, matches: [] };
  if (kind === 'aborted') return null;
  if (kind === 'matches' && Array.isArray(result.matches) && result.matches.length > 0) {
    const matches = result.matches.slice(0, LIMIT);
    return { status: matches.length === LIMIT ? 'Not here? Skip details.' : '', tryAgain: false, matches };
  }
  if (kind === 'none' || kind === 'matches') {
    if (opener === 'find') return { status: `No match for “${title}” in Open Library.`, tryAgain: false, matches: [] };
    return {
      status: `No match for “${title}”. Check the spelling: remove the book and add it again.`,
      tryAgain: false,
      matches: [],
    };
  }
  if (kind === 'timeout') return { status: 'Open Library took too long to answer.', tryAgain: true, matches: [] };
  return { status: "Couldn't reach Open Library.", tryAgain: true, matches: [] };
}

// A match button's accessible name: "<title>, <detailsLine>", or just the title when the line is empty (decision 1).
export function matchName(match) {
  const line = detailsLine(match?.details);
  return line ? `${match.title}, ${line}` : match.title;
}

// Where focus goes when the panel closes (BOOK-05): 'add' (the Add field), 'view' (the book's View on Open Library
// link) or 'find' (the book's Find details button). After Add it is always the Add field, as in BOOK-04.
export function closeFocus(opener, picked) {
  if (opener !== 'find') return 'add';
  return picked ? 'view' : 'find';
}

// The Find details button's accessible name, which holds its visible text.
export function findDetailsName(title) {
  return `Find details for ${title}`;
}
