// Serves the API locally: PORT=5191 npm run dev:api
// WEB_ORIGIN (the web app's address) is allowed to call it from the browser.
import http from 'node:http';
import { createHandler } from './handler.js';

const port = Number(process.env.PORT || 5191);
const handle = createHandler({
  build: { sha: process.env.GIT_SHA || null, builtAt: null },
  allowOrigin: process.env.WEB_ORIGIN || '',
});

http.createServer(async (req, res) => {
  try {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = chunks.length && !['GET', 'HEAD'].includes(req.method) ? Buffer.concat(chunks) : undefined;
    const response = await handle(new Request(`http://localhost:${port}${req.url}`, { method: req.method, headers: req.headers, body }));
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (e) {
    console.error(e);
    res.writeHead(500, { 'content-type': 'application/problem+json' });
    res.end(JSON.stringify({ type: 'urn:reading-list:problem:internal', status: 500 }));
  }
}).listen(port, () => console.log(`api http://localhost:${port}`));
