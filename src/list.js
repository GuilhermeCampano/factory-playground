// A reading list: plain data in, plain data out. The page keeps it in localStorage.
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function addBook(list, title) {
  const clean = title.trim();
  if (!clean) return list;
  return [...list, { id: newId(), title: clean, read: false }];
}

export function toggleRead(list, id) {
  return list.map((b) => (b.id === id ? { ...b, read: !b.read } : b));
}

export function removeBook(list, id) {
  return list.filter((b) => b.id !== id);
}

export function leftToRead(list) {
  const total = list.length;
  if (total === 0) return '';
  const unread = list.filter((b) => b.read !== true).length;
  if (unread === 0) return 'All read';
  return `${unread} of ${total} left to read`;
}

// A valid rating is a whole number from 1 to 5. Anything else reads as unrated (null).
export function ratingOf(book) {
  const r = book.rating;
  return Number.isInteger(r) && r >= 1 && r <= 5 ? r : null;
}

// Sets a book's rating, or removes the key when value is null. Any other value leaves the list as is.
export function setRating(list, id, value) {
  if (value !== null && ratingOf({ rating: value }) === null) return list;
  if (!list.some((b) => b.id === id)) return list;
  return list.map((b) => {
    if (b.id !== id) return b;
    const { rating, ...rest } = b;
    return value === null ? rest : { ...rest, rating: value };
  });
}

// Highest rating first, unrated last; ties keep their added order (Array.prototype.sort is stable).
export function byRating(list) {
  const rank = (b) => ratingOf(b) ?? 0;
  return [...list].sort((a, b) => rank(b) - rank(a));
}

// Only read === true counts as read (same rule as leftToRead); only 'unread' and 'read' filter, anything else shows all.
export function byStatus(list, filter) {
  if (filter === 'unread') return list.filter((b) => b.read !== true);
  if (filter === 'read') return list.filter((b) => b.read === true);
  return [...list];
}

// The export file (#17): { version: 1, books }, each book exactly as stored, 2-space indents.
export function exportBooks(list) {
  return JSON.stringify({ version: 1, books: list }, null, 2);
}

const titleKey = (title) => (typeof title === 'string' ? title.trim().toLowerCase() : null);

// Merges an export file into the list. Returns { list, added, duplicates, unreadable },
// or null when the file is refused. Never changes or removes a book already in the list.
export function importBooks(list, text) {
  if (typeof text !== 'string') return null;
  let data;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    return null;
  }
  if (data === null || typeof data !== 'object' || Array.isArray(data)) return null;
  if (data.version !== 1 || !Array.isArray(data.books)) return null;

  const ids = new Set(list.map((b) => b.id));
  const titles = new Set(list.map((b) => titleKey(b.title)));
  const added = [];
  let duplicates = 0;
  let unreadable = 0;
  for (const entry of data.books) {
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) { unreadable++; continue; }
    const title = typeof entry.title === 'string' ? entry.title.trim() : '';
    if (!title) { unreadable++; continue; }
    const hasId = typeof entry.id === 'string' && entry.id !== '';
    if ((hasId && ids.has(entry.id)) || titles.has(titleKey(title))) { duplicates++; continue; }
    let id = hasId ? entry.id : newId();
    while (!hasId && ids.has(id)) id = newId();
    const book = { id, title, read: entry.read === true };
    const rating = ratingOf(entry);
    if (rating !== null) book.rating = rating;
    ids.add(id);
    titles.add(titleKey(title));
    added.push(book);
  }
  return { list: [...list, ...added], added: added.length, duplicates, unreadable };
}

// The status-line copy for an import result (null = refused file).
export function importMessage(result) {
  if (result === null) return "That file isn't a reading list export. Nothing changed.";
  const { added, duplicates, unreadable } = result;
  let msg = added === 0 ? 'No new books in that file.' : `Added ${added} ${added === 1 ? 'book' : 'books'}.`;
  if (duplicates > 0) msg += ` ${duplicates} already in your list.`;
  if (unreadable > 0) msg += ` ${unreadable} couldn't be read.`;
  return msg;
}

// Book details (BOOK, AD-2): { key, authors, year, coverId }, stored as data, never as addresses.
const WORK_KEY = /^\/works\/OL\d+W$/;
const isWorkKey = (key) => typeof key === 'string' && WORK_KEY.test(key);
const isPositiveInt = (n) => Number.isInteger(n) && n > 0;

// The details that check out, as a new object, or null when there are none or the key is missing or malformed.
// Never rewrites the stored value.
export function detailsOf(book) {
  const d = book?.details;
  if (d === null || typeof d !== 'object' || Array.isArray(d)) return null;
  if (!isWorkKey(d.key)) return null;
  const authors = Array.isArray(d.authors)
    ? d.authors.filter((a) => typeof a === 'string' && a.length >= 1 && a.length <= 200).slice(0, 10)
    : [];
  const out = { key: d.key, authors };
  if (Number.isInteger(d.year) && d.year >= 1 && d.year <= 9999) out.year = d.year;
  if (isPositiveInt(d.coverId)) out.coverId = d.coverId;
  return out;
}

// Stores what detailsOf returns for details, or removes the key when details is null.
// An unknown id or details that don't check out leave the list as is.
export function setDetails(list, id, details) {
  const clean = details === null ? null : detailsOf({ details });
  if (details !== null && clean === null) return list;
  if (!list.some((b) => b.id === id)) return list;
  return list.map((b) => {
    if (b.id !== id) return b;
    const { details: _old, ...rest } = b;
    return clean === null ? rest : { ...rest, details: clean };
  });
}

export function coverUrl(coverId) {
  return isPositiveInt(coverId) ? `https://covers.openlibrary.org/b/id/${coverId}-M.jpg?default=false` : null;
}

export function workUrl(key) {
  return isWorkKey(key) ? `https://openlibrary.org${key}` : null;
}

// "A, B and 3 more · 2016": up to two authors, then a count; a missing part is left out with its separator.
export function detailsLine(details) {
  if (!details) return '';
  const authors = Array.isArray(details.authors) ? details.authors : [];
  const names = authors.slice(0, 2).join(', ');
  const who = authors.length > 2 ? `${names} and ${authors.length - 2} more` : names;
  return [who, details.year].filter((p) => p !== undefined && p !== null && p !== '').join(' · ');
}
