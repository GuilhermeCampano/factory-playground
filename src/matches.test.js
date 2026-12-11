import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchesHeading, panelState, matchName, closeFocus, findDetailsName } from './matches.js';

const match = (n, details = { key: `/works/OL${n}W`, authors: [`Author ${n}`], year: 1960 + n }) => ({ title: `Book ${n}`, details });
const matches = (count) => ({ kind: 'matches', matches: Array.from({ length: count }, (_, i) => match(i + 1)) });

test('H8 the heading names the title and Open Library', () => {
  assert.equal(matchesHeading('Dune'), 'Matches for “Dune” from Open Library');
  assert.equal(matchesHeading('<b>x</b>'), 'Matches for “<b>x</b>” from Open Library');
});

test('H8 loading: "Looking up…", no Try again, no matches', () => {
  const loading = { status: 'Looking up…', tryAgain: false, matches: [] };
  assert.deepEqual(panelState('Dune', null), loading);
  assert.deepEqual(panelState('Dune', undefined), loading);
  assert.deepEqual(panelState('Dune', { kind: 'loading' }), loading);
});

test('H8 one to four matches: an empty status line and the matches in order', () => {
  for (const n of [1, 2, 4]) {
    const result = matches(n);
    const state = panelState('Dune', result);
    assert.equal(state.status, '');
    assert.equal(state.tryAgain, false);
    assert.deepEqual(state.matches, result.matches);
  }
});

test('H8 exactly five matches: "Not here? Skip details."', () => {
  const result = matches(5);
  const state = panelState('Dune', result);
  assert.equal(state.status, 'Not here? Skip details.');
  assert.equal(state.tryAgain, false);
  assert.deepEqual(state.matches, result.matches);
});

test('H8 more than five matches draw the first five, at a limit', () => {
  const result = matches(7);
  const state = panelState('Dune', result);
  assert.deepEqual(state.matches, result.matches.slice(0, 5));
  assert.equal(state.status, 'Not here? Skip details.');
});

test('H8 none: the spelling hint with the title, no Try again', () => {
  const none = { status: 'No match for “Dnue”. Check the spelling: remove the book and add it again.', tryAgain: false, matches: [] };
  assert.deepEqual(panelState('Dnue', { kind: 'none' }), none);
  assert.deepEqual(panelState('Dnue', { kind: 'matches', matches: [] }), none);
});

test('H8 failed and timeout: their message and Try again', () => {
  assert.deepEqual(panelState('Dune', { kind: 'failed' }), { status: "Couldn't reach Open Library.", tryAgain: true, matches: [] });
  assert.deepEqual(panelState('Dune', { kind: 'timeout' }), { status: 'Open Library took too long to answer.', tryAgain: true, matches: [] });
});

test('H8 aborted is never drawn; an unknown kind reads as failed', () => {
  assert.equal(panelState('Dune', { kind: 'aborted' }), null);
  assert.equal(panelState('Dune', { kind: 'weird' }).status, "Couldn't reach Open Library.");
});

test('H8 a match name holds the title and its details line', () => {
  const dune = { title: 'Dune', details: { key: '/works/OL893414W', authors: ['Frank Herbert'], year: 1965, coverId: 11481354 } };
  assert.equal(matchName(dune), 'Dune, Frank Herbert · 1965');
  const many = { title: 'Anthology', details: { key: '/works/OL1W', authors: ['A', 'B', 'C', 'D'], year: 2016 } };
  assert.equal(matchName(many), 'Anthology, A, B and 2 more · 2016');
  assert.equal(matchName({ title: 'Only year', details: { key: '/works/OL2W', authors: [], year: 1999 } }), 'Only year, 1999');
});

test('H8 a match name without a details line is just the title', () => {
  assert.equal(matchName({ title: 'The Road to Dune', details: { key: '/works/OL3W', authors: [] } }), 'The Road to Dune');
});

test('H7 none after Find details: "No match for “<title>” in Open Library.", no Try again', () => {
  const none = { status: 'No match for “Dnue” in Open Library.', tryAgain: false, matches: [] };
  assert.deepEqual(panelState('Dnue', { kind: 'none' }, 'find'), none);
  assert.deepEqual(panelState('Dnue', { kind: 'matches', matches: [] }, 'find'), none);
});

test('H7 none after Add, and by default, keeps the spelling hint', () => {
  const status = 'No match for “Dnue”. Check the spelling: remove the book and add it again.';
  assert.equal(panelState('Dnue', { kind: 'none' }, 'add').status, status);
  assert.equal(panelState('Dnue', { kind: 'none' }).status, status);
});

test('H7 the opener changes nothing but the none copy', () => {
  for (const result of [null, matches(2), matches(5), { kind: 'failed' }, { kind: 'timeout' }, { kind: 'aborted' }]) {
    assert.deepEqual(panelState('Dune', result, 'find'), panelState('Dune', result, 'add'));
  }
});

test('H7 close focus for every opener × picked or not', () => {
  assert.equal(closeFocus('add', true), 'add');
  assert.equal(closeFocus('add', false), 'add');
  assert.equal(closeFocus('find', true), 'view');
  assert.equal(closeFocus('find', false), 'find');
  assert.equal(closeFocus(undefined, false), 'add');
});

test('H7 the Find details name holds its visible text and the title', () => {
  assert.equal(findDetailsName('Gilead'), 'Find details for Gilead');
  assert.equal(findDetailsName('<img src=x>'), 'Find details for <img src=x>');
});
