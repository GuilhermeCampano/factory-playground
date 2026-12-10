import { test } from 'node:test';
import assert from 'node:assert/strict';
import { versionLine } from './version.js';

test('a release names its short commit', () => {
  assert.equal(versionLine({ sha: '4b6bc18e2f0c1a9d3b7e5f6a8c9d0e1f2a3b4c5d' }), 'Version 4b6bc18');
  assert.equal(versionLine({ sha: 'abc1234' }), 'Version abc1234');
});

test('dev has no commit', () => {
  assert.equal(versionLine({ sha: null, builtAt: null }), 'Development build');
});

test('anything that is not a commit reads as dev, never as a version', () => {
  for (const sha of ['', 'main', '<b>x</b>', 'ABC1234', 'abc12', 42]) assert.equal(versionLine({ sha }), 'Development build');
});

test('no answer shows nothing', () => {
  for (const v of [null, undefined, 'oops', 3]) assert.equal(versionLine(v), '');
});
