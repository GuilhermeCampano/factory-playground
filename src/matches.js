// The Book matches panel's words (BOOK-04), as plain functions; index.html only draws them.
import { detailsLine } from './list.js';

const LIMIT = 5;

// "Matches for “Dune” from Open Library": the heading in every state, loading included (UX-6).
export function matchesHeading(title) {
  return `Matches for “${title}” from Open Library`;
}

// What the panel shows for a searchCatalog result, or for loading (null, undefined or { kind: 'loading' }):
// { status, tryAgain, matches }. `aborted` is never drawn, so it returns null.
export function panelState(title, result) {
  const kind = result?.kind ?? 'loading';
  if (kind === 'loading') return { status: 'Looking up…', tryAgain: false, matches: [] };
  if (kind === 'aborted') return null;
  if (kind === 'matches' && Array.isArray(result.matches) && result.matches.length > 0) {
    const matches = result.matches.slice(0, LIMIT);
    return { status: matches.length === LIMIT ? 'Not here? Skip details.' : '', tryAgain: false, matches };
  }
  if (kind === 'none' || kind === 'matches') {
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
