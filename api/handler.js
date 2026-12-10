// The API: one function from a web Request to a Response, so the same code runs under Node
// (api/server.js, for dev and tests) and on any host that speaks fetch (the deploy target).
// It holds no state: every answer comes from the request and the build it runs in.

const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };

function json(status, body, extra = {}) {
  return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extra } });
}

// RFC 9457 problem details, like Saolora's API: a stable `type` the web can switch on.
export function problem(status, name, detail) {
  return json(status, { type: `urn:reading-list:problem:${name}`, title: name, status, detail }, {
    'content-type': 'application/problem+json; charset=utf-8',
  });
}

// build: { sha, builtAt } of the running release, or nulls in dev.
export function createHandler({ build = { sha: null, builtAt: null }, allowOrigin = '' } = {}) {
  const routes = {
    'GET /api/health': () => json(200, { ok: true }),
    'GET /api/version': () => json(200, { sha: build.sha, builtAt: build.builtAt }),
  };

  return async function handle(request) {
    const url = new URL(request.url);
    const cors = allowOrigin ? { 'access-control-allow-origin': allowOrigin, vary: 'origin' } : {};
    if (request.method === 'OPTIONS' && url.pathname.startsWith('/api/')) {
      return new Response(null, { status: 204, headers: { ...cors, 'access-control-allow-methods': 'GET', 'access-control-max-age': '600' } });
    }
    const route = routes[`${request.method} ${url.pathname}`];
    let response;
    if (route) response = await route(url, request);
    else if (Object.keys(routes).some((k) => k.endsWith(` ${url.pathname}`))) response = problem(405, 'method-not-allowed', `${request.method} is not allowed here`);
    else response = problem(404, 'not-found', `No route for ${url.pathname}`);
    for (const [k, v] of Object.entries(cors)) response.headers.set(k, v);
    return response;
  };
}
