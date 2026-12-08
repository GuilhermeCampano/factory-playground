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
