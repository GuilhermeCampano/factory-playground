# Review lens: dependency-free

The playground's own reviewer lens (factory.json `review.add`). Read the diff for these, and report each
finding with the file and line.

- **No runtime dependency.** `package.json` gains no `dependencies`, and `devDependencies` holds only
  `@playwright/test`. No file imports a package that is not built into Node or the browser, and no page loads
  a script, font or style from another origin. The one outside origin the page may talk to is Open Library
  (AD-1): a `fetch` to `https://openlibrary.org` (from `src/catalog.js`), and images from
  `https://covers.openlibrary.org` and the `archive.org` addresses it redirects to. Any other origin, and any
  script, font or style from these, is a finding.
- **Logic in plain functions.** New behaviour lives in `src/` (web) or `api/` (API) as a function with a
  `node:test` test next to it. `index.html` only wires functions to the page; a rule written inline there is a
  finding.
- **One API, two runtimes.** `api/handler.js` takes a web `Request` and returns a `Response`, and uses only
  what both Node 22 and a fetch-style host provide (no `node:` imports, no `process`, no file system). Node-only
  code stays in `api/server.js`.
- **Ports.** Nothing starts or checks a server on 5173 (the owner's port).
