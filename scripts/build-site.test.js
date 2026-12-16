import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const sha = 'a'.repeat(40);

function build(env) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'site-'));
  for (const f of ['index.html', 'src', 'scripts']) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  const r = spawnSync(process.execPath, ['scripts/build-site.js'], { cwd: dir, env: { ...process.env, ...env }, encoding: 'utf8' });
  return { dir, ...r };
}

test('the site holds the page, its modules, a same-site config and the static API answers', () => {
  const { dir, status, stderr } = build({ GIT_SHA: sha });
  assert.equal(status, 0, stderr);
  const files = execFileSync('find', ['.', '-type', 'f'], { cwd: path.join(dir, 'dist'), encoding: 'utf8' }).trim().split('\n').sort();
  assert.deepEqual(files, ['./.nojekyll', './api/health', './api/version', './config.js', './index.html', './src/catalog.js', './src/list.js', './src/matches.js', './src/version.js']);
  assert.equal(fs.readFileSync(path.join(dir, 'dist/config.js'), 'utf8'), "export const API_URL = '.';\n");
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'dist/api/health'), 'utf8')), { ok: true });
  const version = JSON.parse(fs.readFileSync(path.join(dir, 'dist/api/version'), 'utf8'));
  assert.equal(version.sha, sha);
  assert.ok(!Number.isNaN(Date.parse(version.builtAt)));
});

test('every module the page imports is in the site', () => {
  const { dir } = build({ GIT_SHA: sha });
  const html = fs.readFileSync(path.join(dir, 'dist/index.html'), 'utf8');
  const imports = [...html.matchAll(/from '\.\/([^']+)'/g)].map((m) => m[1]);
  assert.ok(imports.length >= 3);
  for (const f of imports) assert.ok(fs.existsSync(path.join(dir, 'dist', f)), `${f} is missing`);
});

test('without the full commit it refuses to build', () => {
  for (const GIT_SHA of ['', 'abc1234', 'main']) {
    const { status, stderr } = build({ GIT_SHA });
    assert.equal(status, 1);
    assert.match(stderr, /GIT_SHA must be the full commit/);
  }
});
