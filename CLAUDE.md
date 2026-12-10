# Reading list

A tiny app for trying the software factory, shaped like Saolora: a web app and an API. No runtime dependencies.

- `npm test` runs every unit test (`node --test`); `npm run test:web` and `npm run test:api` run one side. `npm run check` checks every file parses and the page's imports exist.
- `npm run dev:stack` serves the web app on 5190 and the API on 5191. `PORT=5190 npm run dev` serves the web app alone, `PORT=5191 npm run dev:api` the API alone. Never use port 5173 for checks: that is the owner's.
- Web logic lives in `src/` as plain functions with tests next to them; `index.html` only wires them to the page. `config.js` says where the API is (empty: the same origin); the dev server answers it from `API_URL`.
- The API is `api/handler.js`: one function from a web `Request` to a `Response`, with no `node:` imports, so it can run on a fetch-style host. `api/server.js` runs it on Node. Errors are RFC 9457 problems (`urn:reading-list:problem:<name>`).
- `npm run e2e` runs the browser tests in `e2e/` with Playwright against both services (it starts them on 5190 and 5191). Locally it uses the installed Chrome; CI runs it in Playwright's own image.
- `.github/workflows/handoff-screens.yml` (`node scripts/screens.js`) writes phone and desktop screenshots to `docs/screens/`; the factory runs it on a story's branch before hand-off when the page changed (`factory.json` `handoff`).
- Production is web only, on GitHub Pages (`.github/workflows/pages-deploy.yml`, built by `scripts/build-site.js`, which writes `api/health` and `api/version` as static files). A new API route does not exist in production.
- `scripts/factory.sh validate` checks the factory's artifacts with the pinned factory (`.factory-version`).
- Keep it dependency-free. The one exception is `@playwright/test`, a dev dependency for the e2e tests.
