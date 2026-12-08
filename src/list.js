// A reading list: plain data in, plain data out. The page keeps it in localStorage.
export function addBook(list, title) {
  const clean = title.trim();
  if (!clean) return list;
  return [...list, { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: clean, read: false }];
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
