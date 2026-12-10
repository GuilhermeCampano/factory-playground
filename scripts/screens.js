// Screenshots of the page on a phone and a desktop, written to docs/screens/. The factory runs this
// on a story's branch before hand-off (factory.json handoff.workflows -> handoff-screens.yml), so the
// PR shows how the page looks; locally: node scripts/screens.js (uses the installed Chrome).
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { routeOpenLibrary, seededBooks } from '../e2e/openlibrary.js';

const web = process.env.PORT || '5290';
const api = process.env.API_PORT || '5291';
const out = 'docs/screens';
const sizes = { phone: { width: 390, height: 844 }, desktop: { width: 1280, height: 800 } };

const stack = spawn(process.execPath, ['scripts/dev-stack.js'], {
  env: { ...process.env, PORT: web, API_PORT: api, GIT_SHA: '0000000' },
  stdio: 'inherit',
});

async function ready(url, ms = 20000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if ((await fetch(url)).ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`${url} did not answer`);
}

let browser;
try {
  await ready(`http://localhost:${api}/api/health`);
  await ready(`http://localhost:${web}/`);
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined;
  browser = await chromium.launch(process.env.CI || executablePath ? { executablePath } : { channel: 'chrome' });
  mkdirSync(out, { recursive: true });
  for (const [name, viewport] of Object.entries(sizes)) {
    const page = await browser.newPage({ viewport });
    // Covers come from e2e/fixtures/; nothing reaches Open Library (AD-4).
    const log = await routeOpenLibrary(page);
    await page.goto(`http://localhost:${web}/`);
    await page.evaluate((books) => {
      localStorage.clear();
      localStorage.setItem('books', JSON.stringify(books));
    }, seededBooks);
    await page.reload();
    await page.getByText('Version 0000000').waitFor();
    await page.waitForFunction(() => [...document.querySelectorAll('#books img.cover')].every((i) => i.complete && i.naturalWidth > 0));
    if (log.unrouted.length) throw new Error(`unrouted Open Library requests: ${log.unrouted.join(', ')}`);
    console.log(`${name}: routed ${log.answered.join(', ') || 'no'} cover requests`);
    await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
    console.log(`wrote ${out}/${name}.png`);
    await page.close();
  }
} finally {
  await browser?.close();
  stack.kill('SIGTERM');
}
