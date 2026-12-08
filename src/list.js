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

// A rating is a whole number from 1 to 5. Anything else stored (7, "3", 2.5, null) counts as unrated.
const isRating = (v) => Number.isInteger(v) && v >= 1 && v <= 5;

export function ratingOf(book) {
  return isRating(book?.rating) ? book.rating : null;
}

// Sets a book's rating, or removes it when value is null. Any other value leaves the list as it is.
export function setRating(list, id, value) {
  if (value !== null && !isRating(value)) return list;
  if (!list.some((b) => b.id === id)) return list;
  return list.map((b) => {
    if (b.id !== id) return b;
    if (value === null) {
      const { rating, ...rest } = b;
      return rest;
    }
    return { ...b, rating: value };
  });
}

// Highest rating first, unrated last, ties in added order. For display only: returns a new array.
export function byRating(list) {
  return list
    .map((b, i) => ({ b, i, r: ratingOf(b) ?? 0 }))
    .sort((x, y) => y.r - x.r || x.i - y.i)
    .map((x) => x.b);
}
