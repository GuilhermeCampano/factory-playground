// Builds the production site into dist/: the web app's files, and the two GET routes the page and the
// deploy check read (api/health, api/version) as static answers. Production is web only (GitHub Pages):
// no API process runs there, so any other API route does not exist in production.
//   GIT_SHA=<commit> node scripts/build-site.js
import fs from 'node:fs';
import path from 'node:path';

const sha = process.env.GIT_SHA || '';
if (!/^[0-9a-f]{40}$/.test(sha)) {
  console.error('GIT_SHA must be the full commit being built');
  process.exit(1);
}
const out = 'dist';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'api'), { recursive: true });
fs.cpSync('index.html', path.join(out, 'index.html'));
fs.cpSync('src', path.join(out, 'src'), { recursive: true, filter: (f) => !f.endsWith('.test.js') });
// The page asks for ./api/version, relative to where the site is served (a Pages project site lives
// under /<repo>/).
fs.writeFileSync(path.join(out, 'config.js'), "export const API_URL = '.';\n");
fs.writeFileSync(path.join(out, 'api/health'), JSON.stringify({ ok: true }) + '\n');
fs.writeFileSync(path.join(out, 'api/version'), JSON.stringify({ sha, builtAt: new Date().toISOString() }) + '\n');
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log(`built ${out}/ at ${sha.slice(0, 7)}`);
