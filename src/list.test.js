import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addBook, toggleRead, removeBook, leftToRead, ratingOf, setRating, byRating } from './list.js';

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

// Ratings and sort by rating (#4). Row ids are from docs/specs/issue-4-star-ratings-and-sort-by-rating.md.
const rated = (...ratings) => ratings.map((rating, i) => {
  const b = { id: String(i), title: `Book ${i}`, read: false };
  if (rating !== undefined) b.rating = rating;
  return b;
});
const ids = (list) => list.map((b) => b.id);

test('H1 setRating(list, id, 4) → that book has rating 4, the others unchanged, input not mutated', () => {
  const list = rated(undefined, 2, undefined);
  const before = structuredClone(list);
  const next = setRating(list, '0', 4);
  assert.equal(next[0].rating, 4);
  assert.deepEqual(next[0], { ...before[0], rating: 4 });
  assert.equal(next[1], list[1]);
  assert.equal(next[2], list[2]);
  assert.deepEqual(list, before);
});

test('H2 setRating(list, id, null) on a book rated 4 → the rating key is gone', () => {
  const list = rated(4, 3);
  const next = setRating(list, '0', null);
  assert.equal('rating' in next[0], false);
  assert.equal(next[1].rating, 3);
  assert.equal(list[0].rating, 4);
});

test('H3 byRating on books rated 3, unrated, 5, 3 → 5, 3a, 3b, unrated; input order unchanged', () => {
  const list = rated(3, undefined, 5, 3);
  const before = ids(list);
  assert.deepEqual(ids(byRating(list)), ['2', '0', '3', '1']);
  assert.deepEqual(ids(list), before);
  assert.notEqual(byRating(list), list);
});

test('F1 setRating with 0, 6, 2.5, "3", NaN or undefined → the same list comes back unchanged', () => {
  const list = rated(4, undefined);
  const before = structuredClone(list);
  for (const bad of [0, 6, 2.5, '3', NaN, undefined]) {
    assert.equal(setRating(list, '0', bad), list, `value ${String(bad)}`);
    assert.equal(setRating(list, '1', bad), list, `value ${String(bad)}`);
  }
  assert.deepEqual(list, before);
});

test('F2 setRating with an id that does not exist → the list is unchanged', () => {
  const list = rated(4, undefined);
  const before = structuredClone(list);
  assert.deepEqual(setRating(list, 'nope', 3), before);
  assert.deepEqual(setRating(list, 'nope', null), before);
  assert.deepEqual(list, before);
});

test('F3 ratingOf and byRating on stored 7, 0, "3", 2.5 and null → unrated and sorted last', () => {
  for (const bad of [7, 0, '3', 2.5, null, NaN, undefined]) {
    assert.equal(ratingOf({ id: 'x', title: 'X', rating: bad }), null, `value ${String(bad)}`);
  }
  assert.equal(ratingOf({ id: 'x', title: 'X' }), null);
  for (let n = 1; n <= 5; n++) assert.equal(ratingOf({ id: 'x', title: 'X', rating: n }), n);
  const list = rated(7, 0, 1, '3', 2.5, null);
  assert.deepEqual(ids(byRating(list)), ['2', '0', '1', '3', '4', '5']);
});

test('E3 All books unrated, sort on → added order', () => {
  const list = rated(undefined, undefined, undefined, undefined);
  assert.deepEqual(ids(byRating(list)), ['0', '1', '2', '3']);
});

test('E4 All books rated the same → added order', () => {
  const list = rated(3, 3, 3, 3, 3);
  assert.deepEqual(ids(byRating(list)), ['0', '1', '2', '3', '4']);
});

test('P1 byRating on 1,000 books → correct and stable, under 50 ms', () => {
  const list = Array.from({ length: 1000 }, (_, i) => {
    const b = { id: String(i), title: `Book ${i}`, read: false };
    if (i % 6 !== 0) b.rating = (i % 5) + 1;
    return b;
  });
  const start = performance.now();
  const sorted = byRating(list);
  const ms = performance.now() - start;
  assert.ok(ms < 50, `took ${ms} ms`);
  assert.equal(sorted.length, 1000);
  for (let k = 1; k < sorted.length; k++) {
    const a = ratingOf(sorted[k - 1]) ?? 0;
    const b = ratingOf(sorted[k]) ?? 0;
    assert.ok(a > b || (a === b && Number(sorted[k - 1].id) < Number(sorted[k].id)), `position ${k}`);
  }
});
