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
