import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addBook, toggleRead, removeBook, leftToRead, ratingOf, setRating, byRating, byStatus, exportBooks, importBooks, importMessage, detailsOf, setDetails, coverUrl, workUrl, detailsLine } from './list.js';

test('adds a book, trimmed and unread', () => {
  const [b] = addBook([], '  Dune ');
  assert.equal(b.title, 'Dune');
  assert.equal(b.read, false);
});

test('ignores an empty title', () => {
  assert.deepEqual(addBook([], '   '), []);
});

test('toggles and removes by id', () => {
  const list = addBook(addBook([], 'Dune'), 'Emma');
  const id = list[0].id;
  assert.equal(toggleRead(list, id)[0].read, true);
  assert.deepEqual(removeBook(list, id).map((b) => b.title), ['Emma']);
});

const books = (...reads) => reads.map((read, i) => ({ id: String(i), title: `Book ${i}`, read }));

test('H1 5 books, 2 read → "3 of 5 left to read"', () => {
  assert.equal(leftToRead(books(true, false, true, false, false)), '3 of 5 left to read');
});

test('H2 All books read → "All read"', () => {
  assert.equal(leftToRead(books(true, true, true)), 'All read');
});

test('H3 No books → empty string', () => {
  assert.equal(leftToRead([]), '');
});

test('F1 A stored book with no read field → counted as unread', () => {
  assert.equal(leftToRead([{ id: 'a', title: 'Dune' }, { id: 'b', title: 'Emma', read: true }]), '1 of 2 left to read');
});

test('E1 One unread book → "1 of 1 left to read"', () => {
  assert.equal(leftToRead(books(false)), '1 of 1 left to read');
});

test('E2 One read book → "All read"', () => {
  assert.equal(leftToRead(books(true)), 'All read');
});

test('P1 1,000 books → the line is correct', () => {
  const list = Array.from({ length: 1000 }, (_, i) => ({ id: String(i), title: `Book ${i}`, read: i % 4 === 0 }));
  assert.equal(leftToRead(list), '750 of 1000 left to read');
});

// Rating and sort (#5)
const rated = (...ratings) =>
  ratings.map((r, i) => {
    const b = { id: `r${i}`, title: `Rated ${i}`, read: false };
    if (r !== undefined) b.rating = r;
    return b;
  });
const ids = (list) => list.map((b) => b.id);

test('H1 setRating(list, id, 4) sets rating 4, leaves others and the input untouched', () => {
  const list = rated(undefined, undefined, 2);
  const before = structuredClone(list);
  const out = setRating(list, 'r1', 4);
  assert.notEqual(out, list);
  assert.equal(out[1].rating, 4);
  assert.deepEqual(out[0], before[0]);
  assert.deepEqual(out[2], before[2]);
  assert.deepEqual(list, before);
});

test('H2 setRating(list, id, null) on a book rated 4 removes the rating key and keeps other fields', () => {
  const list = rated(4, 1);
  const out = setRating(list, 'r0', null);
  assert.equal('rating' in out[0], false);
  assert.deepEqual(out[0], { id: 'r0', title: 'Rated 0', read: false });
  assert.equal(list[0].rating, 4);
  assert.deepEqual(out[1], list[1]);
});

test('H3 byRating on 3a, unrated, 5, 3b → 5, 3a, 3b, unrated; input order unchanged', () => {
  const list = rated(3, undefined, 5, 3);
  const out = byRating(list);
  assert.deepEqual(ids(out), ['r2', 'r0', 'r3', 'r1']);
  assert.deepEqual(ids(list), ['r0', 'r1', 'r2', 'r3']);
});

test('H4 setRating with 1..5 stores exactly that number', () => {
  for (const v of [1, 2, 3, 4, 5]) {
    assert.equal(setRating(rated(undefined), 'r0', v)[0].rating, v);
  }
});

test('F1 setRating with an invalid value returns the same list, unchanged', () => {
  const list = rated(2, undefined);
  const before = structuredClone(list);
  for (const v of [0, 6, -1, 2.5, '3', NaN, Infinity, true, undefined]) {
    assert.equal(setRating(list, 'r0', v), list, `value ${String(v)}`);
    assert.equal(setRating(list, 'r1', v), list, `value ${String(v)}`);
  }
  assert.deepEqual(list, before);
});

test('F2 setRating with an unknown id changes no book', () => {
  const list = rated(2, undefined);
  const before = structuredClone(list);
  const out = setRating(list, 'nope', 4);
  assert.deepEqual(out, before);
  assert.deepEqual(list, before);
});

test('F3 ratingOf reads bad values as null and a valid 3 as 3', () => {
  for (const r of [7, 0, '3', 2.5, null, true]) {
    assert.equal(ratingOf({ id: 'a', title: 'A', rating: r }), null, `rating ${String(r)}`);
  }
  assert.equal(ratingOf({ id: 'a', title: 'A' }), null);
  assert.equal(ratingOf({ id: 'a', title: 'A', rating: 3 }), 3);
});

test('F4 byRating puts a valid 2 before stored 7 and "3", which follow in added order', () => {
  const list = rated(7, '3', 2);
  assert.deepEqual(ids(byRating(list)), ['r2', 'r0', 'r1']);
});

test('F5 byRating does not change bad stored values', () => {
  const list = rated(7, 2);
  const out = byRating(list);
  assert.equal(list[0].rating, 7);
  assert.equal(out.find((b) => b.id === 'r0').rating, 7);
});

test('E1 byRating([]) → a new empty array', () => {
  const list = [];
  const out = byRating(list);
  assert.deepEqual(out, []);
  assert.notEqual(out, list);
});

test('E2 One book, rated or not → a one-item list with the same book', () => {
  for (const list of [rated(4), rated(undefined)]) {
    const out = byRating(list);
    assert.equal(out.length, 1);
    assert.equal(out[0], list[0]);
  }
});

test('E3 All books unrated → added order', () => {
  assert.deepEqual(ids(byRating(rated(undefined, undefined, undefined))), ['r0', 'r1', 'r2']);
});

test('E4 All books rated the same → added order', () => {
  assert.deepEqual(ids(byRating(rated(3, 3, 3, 3))), ['r0', 'r1', 'r2', 'r3']);
});

test('E5 setRating(list, id, null) on an unrated book → still no rating, nothing else changes', () => {
  const list = rated(undefined, 5);
  const before = structuredClone(list);
  const out = setRating(list, 'r0', null);
  assert.equal('rating' in out[0], false);
  assert.deepEqual(out, before);
  assert.deepEqual(list, before);
});

test('E6 A read book can be rated and keeps read: true and its title', () => {
  const list = [{ id: 'a', title: 'Dune', read: true }];
  assert.deepEqual(setRating(list, 'a', 5)[0], { id: 'a', title: 'Dune', read: true, rating: 5 });
});

test('E7 setRating replaces a bad stored "3" with the number 3', () => {
  const out = setRating(rated('3'), 'r0', 3);
  assert.equal(out[0].rating, 3);
  assert.equal(typeof out[0].rating, 'number');
});

test('I1 Rating again replaces the value; repeating the same value is idempotent', () => {
  const list = rated(undefined);
  assert.equal(setRating(setRating(list, 'r0', 4), 'r0', 2)[0].rating, 2);
  const once = setRating(list, 'r0', 4);
  assert.deepEqual(setRating(once, 'r0', 4), once);
});

test('P1 byRating on 1,000 books with mixed and bad ratings → stable order in under 50 ms', () => {
  const values = [1, 2, 3, 4, 5, undefined, 7, '3', 2.5, null, 0];
  const list = Array.from({ length: 1000 }, (_, i) => {
    const b = { id: String(i), title: `Book ${i}`, read: false };
    const r = values[i % values.length];
    if (r !== undefined) b.rating = r;
    return b;
  });
  const start = performance.now();
  const out = byRating(list);
  const ms = performance.now() - start;
  assert.ok(ms < 50, `took ${ms} ms`);
  assert.equal(out.length, 1000);
  for (let i = 1; i < out.length; i++) {
    const a = ratingOf(out[i - 1]) ?? 0;
    const b = ratingOf(out[i]) ?? 0;
    assert.ok(a > b || (a === b && Number(out[i - 1].id) < Number(out[i].id)), `order at ${i}`);
  }
});

// Filter by status (#12)
const FILTERS = ['unread', 'read', 'all', undefined, null, '', 'garbage', 'Read', 'UNREAD', 1, {}];
const UNKNOWN = [undefined, null, '', 'garbage', 'Read', 'UNREAD', 1, {}];

test('H1 byStatus on read, unread, read, unread with "unread" → ids 1, 3', () => {
  assert.deepEqual(ids(byStatus(books(true, false, true, false), 'unread')), ['1', '3']);
});

test('H2 byStatus on the same list with "read" → ids 0, 2', () => {
  assert.deepEqual(ids(byStatus(books(true, false, true, false), 'read')), ['0', '2']);
});

test('H3 byStatus on the same list with "all" → ids 0, 1, 2, 3', () => {
  assert.deepEqual(ids(byStatus(books(true, false, true, false), 'all')), ['0', '1', '2', '3']);
});

test('F1 byStatus with unknown filters → every book, in added order', () => {
  const list = books(true, false, true, false);
  for (const f of UNKNOWN) {
    assert.deepEqual(ids(byStatus(list, f)), ['0', '1', '2', '3'], `filter ${String(f)}`);
  }
});

test('F2 byStatus: no read field, "yes", 1, null, "true" → in "unread", not in "read"', () => {
  const list = [{ id: 'a', title: 'A' }, ...['yes', 1, null, 'true'].map((read, i) => ({ id: `b${i}`, title: `B${i}`, read }))];
  assert.deepEqual(ids(byStatus(list, 'unread')), ['a', 'b0', 'b1', 'b2', 'b3']);
  assert.deepEqual(byStatus(list, 'read'), []);
});

test('F3 byStatus with no filter argument → every book', () => {
  const list = books(true, false);
  assert.deepEqual(ids(byStatus(list)), ['0', '1']);
});

test('E1 byStatus([]) → a new empty array for every filter', () => {
  const list = [];
  for (const f of ['unread', 'read', 'all', 'garbage']) {
    const out = byStatus(list, f);
    assert.deepEqual(out, [], `filter ${f}`);
    assert.notEqual(out, list, `filter ${f}`);
  }
});

test('E2 byStatus when every book is read → "unread" is [], "read" is every book', () => {
  const list = books(true, true, true);
  assert.deepEqual(byStatus(list, 'unread'), []);
  assert.deepEqual(ids(byStatus(list, 'read')), ['0', '1', '2']);
});

test('E3 byStatus when no book is read → "read" is [], "unread" is every book', () => {
  const list = books(false, false, false);
  assert.deepEqual(byStatus(list, 'read'), []);
  assert.deepEqual(ids(byStatus(list, 'unread')), ['0', '1', '2']);
});

test('E4 byStatus on one book → the same object when it matches, [] when not', () => {
  const list = books(true);
  assert.equal(byStatus(list, 'read')[0], list[0]);
  assert.equal(byStatus(list, 'all')[0], list[0]);
  assert.deepEqual(byStatus(list, 'unread'), []);
});

test('E5 byStatus always returns a new array holding the same book objects', () => {
  const list = books(true, false, true, false);
  for (const f of FILTERS) {
    const out = byStatus(list, f);
    assert.notEqual(out, list, `filter ${String(f)}`);
    for (const b of out) assert.ok(list.includes(b), `filter ${String(f)}`);
  }
});

test('I1 byStatus leaves the input unchanged and gives the same result twice', () => {
  const list = [...books(true, false, true, false), { id: 'x', title: 'X' }, { id: 'y', title: 'Y', read: 'yes' }];
  const before = structuredClone(list);
  for (const f of FILTERS) {
    const first = byStatus(list, f);
    assert.deepEqual(list, before, `filter ${String(f)}`);
    assert.deepEqual(byStatus(list, f), first, `filter ${String(f)}`);
  }
});

test('P1 byStatus on 1,000 books, one in four read, with "unread" → 750 in added order in under 50 ms', () => {
  const list = Array.from({ length: 1000 }, (_, i) => ({ id: String(i), title: `Book ${i}`, read: i % 4 === 0 }));
  const start = performance.now();
  const out = byStatus(list, 'unread');
  const ms = performance.now() - start;
  assert.ok(ms < 50, `took ${ms} ms`);
  assert.equal(out.length, 750);
  for (let i = 1; i < out.length; i++) assert.ok(Number(out[i - 1].id) < Number(out[i].id), `order at ${i}`);
  assert.ok(out.every((b) => b.read !== true));
});

// Export and import (#17)
const file = (books) => JSON.stringify({ version: 1, books });
const importOne = (entry, list = []) => importBooks(list, file([entry]));

test('H1 exportBooks writes { version: 1, books } with 2-space indents, books as stored', () => {
  const list = [{ id: 'a', title: 'Dune', read: true, rating: 5 }, { id: 'b', title: 'Emma', read: false }];
  const text = exportBooks(list);
  assert.equal(text, JSON.stringify({ version: 1, books: list }, null, 2));
  assert.deepEqual(JSON.parse(text), { version: 1, books: list });
  assert.equal('rating' in JSON.parse(text).books[1], false);
});

test('H2 round trip into an empty list keeps the books and ids', () => {
  const books = [
    { id: 'a', title: 'Dune', read: false, rating: 4 },
    { id: 'b', title: 'Emma', read: false },
    { id: 'c', title: 'Ulysses', read: true },
  ];
  assert.deepEqual(importBooks([], exportBooks(books)), { list: books, added: 3, duplicates: 0, unreadable: 0 });
});

test('H3 2 new books into a list of 2 → originals first, then file order', () => {
  const list = [{ id: 'a', title: 'Dune', read: true }, { id: 'b', title: 'Emma', read: false }];
  const before = structuredClone(list);
  const r = importBooks(list, file([{ id: 'd', title: 'Zed', read: false }, { id: 'c', title: 'Alpha', read: true }]));
  assert.deepEqual(r.list.slice(0, 2), before);
  assert.deepEqual(ids(r.list), ['a', 'b', 'd', 'c']);
  assert.equal(r.added, 2);
});

test('H4 importMessage copy', () => {
  assert.equal(importMessage({ added: 3, duplicates: 0, unreadable: 0 }), 'Added 3 books.');
  assert.equal(importMessage({ added: 1, duplicates: 0, unreadable: 0 }), 'Added 1 book.');
  assert.equal(importMessage({ added: 0, duplicates: 3, unreadable: 0 }), 'No new books in that file. 3 already in your list.');
  assert.equal(importMessage({ added: 2, duplicates: 2, unreadable: 1 }), "Added 2 books. 2 already in your list. 1 couldn't be read.");
  assert.equal(importMessage(null), "That file isn't a reading list export. Nothing changed.");
});

test('F1 refused files → null', () => {
  const bad = ['', 'not json', '{', '[]', 'null', '42', '"text"', '{}', '{"version":1}', '{"version":1,"books":{}}',
    '{"version":2,"books":[]}', '{"version":"1","books":[]}', '{"books":[]}'];
  for (const text of bad) assert.equal(importBooks([], text), null, text);
});

test('F2 unreadable entries are skipped and counted', () => {
  const r = importBooks([], file([{ title: '' }, { title: '   ' }, { title: 42 }, {}, null, 7, 'Dune', []]));
  assert.deepEqual(r, { list: [], added: 0, duplicates: 0, unreadable: 8 });
});

test('F3 only a whole rating from 1 to 5 is kept', () => {
  for (const rating of [9, 0, 2.5, '3', null]) {
    assert.equal('rating' in importOne({ title: 'Dune', rating }).list[0], false, String(rating));
  }
  assert.equal(importOne({ title: 'Dune', rating: 4 }).list[0].rating, 4);
});

test('F4 only read: true reads as read', () => {
  for (const read of ['yes', 1, 'true', undefined]) assert.equal(importOne({ title: 'Dune', read }).list[0].read, false);
  assert.equal(importOne({ title: 'Dune', read: true }).list[0].read, true);
});

test('F5 a bad or missing id gets a fresh one; a good id is kept', () => {
  const list = [{ id: 'x0', title: 'Emma', read: false }];
  for (const entry of [{ title: 'Dune', id: '' }, { title: 'Dune', id: 42 }, { title: 'Dune', id: null }, { title: 'Dune' }]) {
    const { id } = importOne(entry, list).list[1];
    assert.equal(typeof id, 'string');
    assert.ok(id.length > 0);
    assert.notEqual(id, 'x0');
  }
  assert.equal(importOne({ title: 'Dune', id: 'x1' }, list).list[1].id, 'x1');
});

test('F6 extra fields are dropped and Object.prototype is not polluted', () => {
  const text = '{"version":1,"books":[{"id":"a","title":"Dune","read":true,"rating":3,"extra":1,"author":"Herbert","__proto__":{"polluted":true}}]}';
  const [book] = importBooks([], text).list;
  assert.deepEqual(Object.keys(book).sort(), ['id', 'rating', 'read', 'title']);
  assert.equal(Object.getPrototypeOf(book), Object.prototype);
  assert.equal({}.polluted, undefined);
  assert.equal(book.polluted, undefined);
});

test('F7 a duplicate by id is skipped and the existing book is unchanged', () => {
  const list = [{ id: 'a', title: 'Dune', read: false, rating: 2 }];
  const r = importOne({ id: 'a', title: 'Other', read: true, rating: 5 }, list);
  assert.deepEqual(r, { list: [{ id: 'a', title: 'Dune', read: false, rating: 2 }], added: 0, duplicates: 1, unreadable: 0 });
});

test('F8 a duplicate by title ignores case and surrounding spaces', () => {
  const r = importOne({ id: 'z', title: '  dUNE ' }, [{ id: 'a', title: 'Dune', read: false }]);
  assert.equal(r.added, 0);
  assert.equal(r.duplicates, 1);
});

test('F9 non-string text → null, no throw', () => {
  assert.equal(importBooks([], undefined), null);
  assert.equal(importBooks([], null), null);
});

test('E1 exporting an empty list, then importing it', () => {
  const text = exportBooks([]);
  assert.equal(text, '{\n  "version": 1,\n  "books": []\n}');
  const r = importBooks([], text);
  assert.equal(r.added, 0);
  assert.equal(importMessage(r), 'No new books in that file.');
});

test('E2 an empty books array changes nothing', () => {
  const list = [{ id: 'a', title: 'Dune', read: true }];
  assert.deepEqual(importBooks(list, '{"version":1,"books":[]}'), { list, added: 0, duplicates: 0, unreadable: 0 });
});

test('E3 repeats inside one file count as duplicates', () => {
  const r = importBooks([], file([
    { id: 'a', title: 'Dune' }, { id: 'b', title: 'dune ' },
    { id: 'c', title: 'Emma' }, { id: 'c', title: 'Ulysses' },
  ]));
  assert.deepEqual(r.list.map((b) => b.title), ['Dune', 'Emma']);
  assert.equal(r.duplicates, 2);
});

test('E4 inner spaces are kept; non-ASCII case is ignored', () => {
  const r = importBooks([], file([{ title: 'The  Hobbit' }, { title: 'The Hobbit' }, { title: 'Émile' }, { title: 'émile' }]));
  assert.deepEqual(r.list.map((b) => b.title), ['The  Hobbit', 'The Hobbit', 'Émile']);
  assert.equal(r.duplicates, 1);
});

test('E5 long titles, quotes, emoji and <script> survive the round trip', () => {
  const books = [
    { id: 'a', title: 'x'.repeat(10000), read: false },
    { id: 'b', title: 'He said "hi" \'there\'', read: false },
    { id: 'c', title: 'Books 📚✨', read: false },
    { id: 'd', title: '<script>alert(1)</script>', read: false },
  ];
  assert.deepEqual(importBooks([], exportBooks(books)).list, books);
});

test('E6 a leading UTF-8 BOM is accepted', () => {
  const text = file([{ id: 'a', title: 'Dune', read: false }]);
  assert.deepEqual(importBooks([], '﻿' + text), importBooks([], text));
  assert.equal(importBooks([], '﻿' + text).added, 1);
});

test('E7 a stored bad rating is exported as stored, and re-import changes nothing', () => {
  const list = [{ id: 'a', title: 'Dune', read: false, rating: 7 }];
  assert.equal(JSON.parse(exportBooks(list)).books[0].rating, 7);
  assert.deepEqual(importBooks(list, exportBooks(list)), { list, added: 0, duplicates: 1, unreadable: 0 });
});

test('E8 counts of 1 and 0 in the message', () => {
  assert.equal(importMessage({ added: 0, duplicates: 1, unreadable: 1 }), "No new books in that file. 1 already in your list. 1 couldn't be read.");
  assert.equal(importMessage({ added: 1, duplicates: 0, unreadable: 0 }), 'Added 1 book.');
});

test('I1 importing the same file twice adds nothing the second time', () => {
  const text = file([{ id: 'a', title: 'Dune' }, { title: 'Emma' }, { id: 'c', title: 'Ulysses', read: true }]);
  const first = importBooks([], text);
  const second = importBooks(first.list, text);
  assert.deepEqual(second, { list: first.list, added: 0, duplicates: 3, unreadable: 0 });
});

test('I2 frozen inputs are not mutated', () => {
  const list = Object.freeze([Object.freeze({ id: 'a', title: 'Dune', read: true, rating: 5 }), Object.freeze({ id: 'b', title: 'Emma', read: false })]);
  const copy = structuredClone(list);
  const text = exportBooks(list);
  importBooks(list, file([{ id: 'a', title: 'X', read: false }, { title: 'New' }]));
  assert.deepEqual(list, copy);
  assert.equal(typeof text, 'string');
});

test('I3 a refused file leaves the list untouched', () => {
  const list = [{ id: 'a', title: 'Dune', read: true }];
  const copy = structuredClone(list);
  assert.equal(importBooks(list, '{"version":2,"books":[{"title":"Emma"}]}'), null);
  assert.deepEqual(list, copy);
});

test('A1 the copy matches the brief character for character', () => {
  assert.equal(importMessage(null), "That file isn't a reading list export. Nothing changed.");
  assert.equal(importMessage({ added: 1, duplicates: 2, unreadable: 3 }), "Added 1 book. 2 already in your list. 3 couldn't be read.");
  assert.equal(importMessage({ added: 2, duplicates: 0, unreadable: 0 }), 'Added 2 books.');
  assert.doesNotMatch(importMessage({ added: 2, duplicates: 2, unreadable: 2 }), /  |’/);
});

test('P1 1,000 books into 1,000 with half duplicates, under 100 ms', () => {
  const list = Array.from({ length: 1000 }, (_, i) => ({ id: `l${i}`, title: `Book ${i}`, read: false }));
  const entries = Array.from({ length: 1000 }, (_, i) => (i % 2 ? { id: `f${i}`, title: `New ${i}` } : { id: `f${i}`, title: `book ${i}` }));
  const text = file(entries);
  const start = performance.now();
  const r = importBooks(list, text);
  const ms = performance.now() - start;
  assert.equal(r.added, 500);
  assert.equal(r.duplicates, 500);
  assert.equal(r.list.length, 1500);
  assert.deepEqual(ids(r.list.slice(1000)), entries.filter((_, i) => i % 2).map((e) => e.id));
  assert.ok(ms < 100, `${ms} ms`);
});

test('P2 1,000 books with no ids get 1,000 unique ids', () => {
  const r = importBooks([], file(Array.from({ length: 1000 }, (_, i) => ({ title: `Book ${i}` }))));
  assert.equal(new Set(ids(r.list)).size, 1000);
});

// Book details (#30, BOOK-01)
const DUNE = { key: '/works/OL893414W', authors: ['Frank Herbert'], year: 1965, coverId: 11481354 };
const withDetails = (details) => ({ id: 'd', title: 'Dune', read: false, details });
const three = () => [
  { id: 'a', title: 'Emma', read: true },
  { id: 'b', title: 'Dune', read: false, rating: 4 },
  { id: 'c', title: 'Kindred', read: false },
];

test('H1 Valid details → detailsOf returns an equal, new object', () => {
  const book = withDetails({ ...DUNE });
  const d = detailsOf(book);
  assert.deepEqual(d, DUNE);
  assert.notEqual(d, book.details);
  assert.notEqual(d.authors, book.details.authors);
});

test('H2 setDetails on the middle of three books → only that book gains them', () => {
  const list = three();
  const out = setDetails(list, 'b', DUNE);
  assert.notEqual(out, list);
  assert.equal(out[0], list[0]);
  assert.equal(out[2], list[2]);
  assert.deepEqual(out[1], { id: 'b', title: 'Dune', read: false, rating: 4, details: detailsOf({ details: DUNE }) });
});

test('H3 setDetails(list, id, null) → no details key; title, read and rating kept', () => {
  const list = setDetails(three(), 'b', DUNE);
  const out = setDetails(list, 'b', null);
  assert.equal('details' in out[1], false);
  assert.deepEqual(out[1], { id: 'b', title: 'Dune', read: false, rating: 4 });
});

test('H4 coverUrl and workUrl → the exact Open Library addresses', () => {
  assert.equal(coverUrl(11481354), 'https://covers.openlibrary.org/b/id/11481354-M.jpg?default=false');
  assert.equal(workUrl('/works/OL893414W'), 'https://openlibrary.org/works/OL893414W');
});

test('H5 detailsLine with one, two, three and five authors, with and without a year', () => {
  assert.equal(detailsLine({ key: DUNE.key, authors: ['Frank Herbert'] }), 'Frank Herbert');
  assert.equal(detailsLine({ key: DUNE.key, authors: ['Frank Herbert'], year: 1965 }), 'Frank Herbert · 1965');
  assert.equal(detailsLine({ key: DUNE.key, authors: ['Ann VanderMeer', 'Jeff VanderMeer'] }), 'Ann VanderMeer, Jeff VanderMeer');
  assert.equal(
    detailsLine({ key: DUNE.key, authors: ['Ann VanderMeer', 'Jeff VanderMeer', 'C'] }),
    'Ann VanderMeer, Jeff VanderMeer and 1 more',
  );
  assert.equal(
    detailsLine({ key: DUNE.key, authors: ['Ursula K. Le Guin', 'Brian Attebery', 'C', 'D', 'E'], year: 2016 }),
    'Ursula K. Le Guin, Brian Attebery and 3 more · 2016',
  );
});

test('F1 No details, null, a string, a number, an array → detailsOf returns null', () => {
  assert.equal(detailsOf({ id: 'x', title: 'T', read: false }), null);
  for (const details of [null, 'details', 42, [DUNE]]) assert.equal(detailsOf(withDetails(details)), null);
});

test('F2 key missing or malformed → null', () => {
  const { key, ...noKey } = DUNE;
  assert.equal(detailsOf(withDetails(noKey)), null);
  for (const bad of [42, 'x', '.evil.com/works/OL1W', '/works/OL1W/x', 'https://evil.com/works/OL1W', '/works/OL1W\n', '/works/OLW', '/books/OL1M']) {
    assert.equal(detailsOf(withDetails({ ...DUNE, key: bad })), null, JSON.stringify(bad));
  }
});

test('F3 bad year and coverId → those fields absent, key and authors kept', () => {
  for (const year of ['1965', 0, 10000, 1965.5]) {
    const d = detailsOf(withDetails({ ...DUNE, year }));
    assert.equal('year' in d, false, JSON.stringify(year));
    assert.equal(d.key, DUNE.key);
    assert.deepEqual(d.authors, DUNE.authors);
  }
  for (const coverId of [0, -3, '1', 1.5, NaN]) {
    const d = detailsOf(withDetails({ ...DUNE, coverId }));
    assert.equal('coverId' in d, false, String(coverId));
    assert.equal(d.key, DUNE.key);
    assert.deepEqual(d.authors, DUNE.authors);
  }
});

test('F4 authors missing, a string, or an object → authors: []', () => {
  const { authors, ...noAuthors } = DUNE;
  assert.deepEqual(detailsOf(withDetails(noAuthors)).authors, []);
  assert.deepEqual(detailsOf(withDetails({ ...DUNE, authors: 'Frank Herbert' })).authors, []);
  assert.deepEqual(detailsOf(withDetails({ ...DUNE, authors: { 0: 'Frank Herbert' } })).authors, []);
});

test('F5 extra fields in stored details → not returned by detailsOf nor stored by setDetails', () => {
  const stored = JSON.parse(
    '{"key":"/works/OL893414W","authors":["Frank Herbert"],"coverUrl":"https://evil.com/x.jpg","__proto__":{"polluted":1},"constructor":"x"}',
  );
  const d = detailsOf(withDetails(stored));
  assert.deepEqual(Object.keys(d), ['key', 'authors']);
  assert.equal(Object.getPrototypeOf(d), Object.prototype);
  assert.equal(d.polluted, undefined);
  const out = setDetails(three(), 'b', stored);
  assert.deepEqual(Object.keys(out[1].details), ['key', 'authors']);
  assert.equal(out[1].details.coverUrl, undefined);
  assert.equal(out[1].details.polluted, undefined);
});

test('F6 setDetails with an unknown id, { key: "x" } or undefined → the same list', () => {
  const list = three();
  assert.equal(setDetails(list, 'nope', DUNE), list);
  assert.equal(setDetails(list, 'b', { key: 'x' }), list);
  assert.equal(setDetails(list, 'b', undefined), list);
  assert.equal(setDetails(list, 'nope', null), list);
});

test('F7 coverUrl / workUrl given non-matching values → null', () => {
  for (const v of [0, -1, 1.5, '11481354', null, NaN, undefined]) assert.equal(coverUrl(v), null, String(v));
  for (const v of ['x', '/works/OL1W/x', '.evil.com/works/OL1W', 'https://evil.com/works/OL1W', '/works/OL1W\n', 1, null, undefined, ['/works/OL1W']]) {
    assert.equal(workUrl(v), null, JSON.stringify(v));
  }
});

test('E1 14 authors with bad entries → bad ones dropped, first 10 kept in order; 200 chars kept', () => {
  const a200 = 'a'.repeat(200);
  const a201 = 'b'.repeat(201);
  const authors = ['A1', '', 'A2', 42, a200, null, 'A4', a201, 'A5', 'A6', 'A7', 'A8', 'A9', 'A10'];
  const d = detailsOf(withDetails({ ...DUNE, authors: [...authors] }));
  assert.deepEqual(d.authors, ['A1', 'A2', a200, 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10']);
  // with 12 good names left after dropping, only the first 10 are kept
  const more = detailsOf(withDetails({ ...DUNE, authors: [...authors, 'A11', 'A12'] }));
  assert.deepEqual(more.authors, d.authors);
});

test('E2 detailsLine edge cases: no authors and no year, year only, null', () => {
  assert.equal(detailsLine({ key: DUNE.key, authors: [] }), '');
  assert.equal(detailsLine({ key: DUNE.key, authors: [], year: 1965 }), '1965');
  assert.equal(detailsLine(null), '');
});

test('E3 year 1 and 9999, coverId 1 → kept', () => {
  assert.equal(detailsOf(withDetails({ ...DUNE, year: 1 })).year, 1);
  assert.equal(detailsOf(withDetails({ ...DUNE, year: 9999 })).year, 9999);
  assert.equal(detailsOf(withDetails({ ...DUNE, coverId: 1 })).coverId, 1);
});

test('E4 malformed stored details → toggleRead, setRating, detailsOf leave it as it was', () => {
  const bad = { key: 'x' };
  const list = [{ id: 'm', title: 'Dune', read: false, details: bad }];
  assert.equal(toggleRead(list, 'm')[0].details, bad);
  assert.equal(setRating(list, 'm', 3)[0].details, bad);
  assert.equal(setRating(setRating(list, 'm', 3), 'm', null)[0].details, bad);
  assert.equal(detailsOf(list[0]), null);
  assert.equal(list[0].details, bad);
  assert.deepEqual(bad, { key: 'x' });
});

test('E5 a book saved before BOOK → existing functions behave as before; no details key', () => {
  const list = [
    { id: 'o1', title: 'Old', read: false, rating: 2 },
    { id: 'o2', title: 'Older', read: true },
  ];
  const before = JSON.stringify(list);
  const toggled = toggleRead(list, 'o1');
  assert.deepEqual(toggled[0], { id: 'o1', title: 'Old', read: true, rating: 2 });
  assert.deepEqual(setRating(list, 'o2', 5)[1], { id: 'o2', title: 'Older', read: true, rating: 5 });
  assert.deepEqual(ids(byRating(list)), ['o1', 'o2']);
  assert.deepEqual(ids(byStatus(list, 'read')), ['o2']);
  assert.equal(leftToRead(list), '1 of 2 left to read');
  for (const b of [...toggled, ...setRating(list, 'o2', 5), ...byRating(list), ...byStatus(list, 'all')]) {
    assert.equal('details' in b, false);
  }
  assert.equal(JSON.stringify(list), before);
});

test('I1 setDetails twice, then null twice → equal results; input never mutated', () => {
  const list = three();
  const snapshot = JSON.stringify(list);
  const input = { ...DUNE, authors: [...DUNE.authors] };
  const inputSnap = JSON.stringify(input);
  const once = setDetails(list, 'b', input);
  const twice = setDetails(once, 'b', input);
  assert.deepEqual(twice, once);
  const cleared = setDetails(twice, 'b', null);
  assert.deepEqual(setDetails(cleared, 'b', null), cleared);
  assert.equal(JSON.stringify(list), snapshot);
  assert.equal(JSON.stringify(input), inputSnap);
  assert.notEqual(once[1].details, input);
  assert.deepEqual(once[1].details, DUNE);
});

test('A1 markup in an author name → detailsLine returns it verbatim', () => {
  assert.equal(detailsLine({ key: DUNE.key, authors: ['<b>Frank</b>'] }), '<b>Frank</b>');
  assert.equal(
    detailsLine({ key: DUNE.key, authors: ['<img src=x onerror=alert(1)>'], year: 1965 }),
    '<img src=x onerror=alert(1)> · 1965',
  );
});

test('P1 setDetails on a 1,000-book list → well under 50 ms', () => {
  const list = Array.from({ length: 1000 }, (_, i) => ({ id: String(i), title: `Book ${i}`, read: false }));
  const start = performance.now();
  const out = setDetails(list, '999', DUNE);
  const ms = performance.now() - start;
  assert.deepEqual(out[999].details, DUNE);
  assert.ok(ms < 50, `${ms} ms`);
});
