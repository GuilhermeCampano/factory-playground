# Reading list

A tiny app for trying the software factory. No runtime dependencies.

- `npm test` runs the unit tests (`node --test`).
- `PORT=5190 npm run dev` serves the app. Never use port 5173 for checks: that is the owner's.
- Logic lives in `src/` as plain functions with tests next to them; `index.html` only wires them to the page.
- `npm run e2e` runs the browser tests in `e2e/` with Playwright, using the installed Chrome. It starts its own server on port 5190.
- Keep it dependency-free. The one exception is `@playwright/test`, a dev dependency for the e2e tests.
