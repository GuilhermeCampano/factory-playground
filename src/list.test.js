import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addBook, toggleRead, removeBook, leftToRead } from './list.js';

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
