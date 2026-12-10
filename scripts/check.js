// A dependency-free lint: every JavaScript file must parse (node --check), and the script in
// index.html must import only files that exist. Run with `npm run check`.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const skip = new Set(['node_modules', '.git', '.factory', '.factory-bin', 'test-results', 'playwright-report', 'dist']);
const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(m?js)$/.test(e.name)) files.push(p);
  }
})('.');

let failed = 0;
for (const f of files) {
  try {
    execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
  } catch (e) {
    failed++;
    console.error(`${f}: ${String(e.stderr).trim()}`);
  }
}
const html = fs.readFileSync('index.html', 'utf8');
for (const [, spec] of html.matchAll(/from '(\.\/[^']+)'/g)) {
  if (!fs.existsSync(spec)) { failed++; console.error(`index.html: imports ${spec}, which does not exist`); }
}
console.log(`check: ${files.length} files, ${failed ? `${failed} problems` : 'all right'}`);
process.exit(failed ? 1 : 0);
