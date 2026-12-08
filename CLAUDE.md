# Reading list

A tiny app for trying the software factory. No dependencies.

- `npm test` runs the unit tests (`node --test`).
- `PORT=5190 npm run dev` serves the app. Never use port 5173 for checks: that is the owner's.
- Logic lives in `src/` as plain functions with tests next to them; `index.html` only wires them to the page.
- Keep it dependency-free.
