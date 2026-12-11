// scripts/factory.sh installs the pinned factory once, even when several runs start together (the board, a
// `factory.sh status`, the Claude Code plugin's bin/factory), and never leaves half an install behind.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const launcher = path.join(import.meta.dirname, 'factory.sh');
const sha = 'a'.repeat(40);

/** A repo with the launcher and a pin, and a fake npm that installs slowly and counts its installs. */
function repo({ fail = false } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'launcher-'));
  fs.mkdirSync(path.join(root, 'scripts'));
  fs.copyFileSync(launcher, path.join(root, 'scripts/factory.sh'));
  fs.writeFileSync(path.join(root, '.factory-version'), `${sha}\n`);
  const bin = path.join(root, 'fakebin');
  fs.mkdirSync(bin);
  fs.writeFileSync(
    path.join(bin, 'npm'),
    `#!/usr/bin/env bash
echo x >> "${root}/installs"
sleep 1
${fail ? 'exit 1' : ''}
mkdir -p node_modules/.bin node_modules/yaml
sleep 1
echo 'export default 1' > node_modules/yaml/index.js
printf '#!/bin/sh\\n[ -f "$(dirname "$0")/../yaml/index.js" ] && echo "factory $*"\\n' > node_modules/.bin/factory
chmod +x node_modules/.bin/factory
`,
    { mode: 0o755 },
  );
  return { root, env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, FACTORY_BIN: '', FACTORY_REF: '' } };
}
const run = (r, args) =>
  new Promise((ok) => {
    const p = spawn('bash', [path.join(r.root, 'scripts/factory.sh'), ...args], { env: r.env });
    let out = '';
    let err = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (err += d));
    p.on('close', (code) => ok({ code, out: out.trim(), err }));
  });

test('three runs started together install once, and every one runs the complete install', async () => {
  const r = repo();
  const results = await Promise.all([run(r, ['status']), run(r, ['--help']), run(r, [])]);
  for (const x of results) assert.equal(x.code, 0, x.err);
  assert.deepEqual(results.map((x) => x.out), ['factory status', 'factory --help', 'factory']);
  assert.equal(fs.readFileSync(path.join(r.root, 'installs'), 'utf8').trim().split('\n').length, 1);
  assert.deepEqual(fs.readdirSync(path.join(r.root, '.factory-bin')), [sha], 'no lock or temporary folder is left');
  // Installed: the next run doesn't install again.
  assert.equal((await run(r, ['status'])).code, 0);
  assert.equal(fs.readFileSync(path.join(r.root, 'installs'), 'utf8').trim().split('\n').length, 1);
});

test('a failed install leaves nothing behind, so the next run installs again', async () => {
  const r = repo({ fail: true });
  const x = await run(r, ['status']);
  assert.notEqual(x.code, 0);
  assert.deepEqual(fs.readdirSync(path.join(r.root, '.factory-bin')), []);
});

test('a lock left by a killed run is taken over once it is old', async () => {
  const r = repo();
  const lock = path.join(r.root, '.factory-bin/.lock');
  fs.mkdirSync(lock, { recursive: true });
  const old = new Date(Date.now() - 11 * 60_000);
  fs.utimesSync(lock, old, old);
  const x = await run(r, ['status']);
  assert.equal(x.code, 0, x.err);
  assert.equal(x.out, 'factory status');
});
