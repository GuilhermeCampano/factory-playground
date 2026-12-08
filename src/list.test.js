import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addBook, toggleRead, removeBook } from './list.js';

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
