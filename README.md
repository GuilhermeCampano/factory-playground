# Reading list

A tiny app for trying out the [software factory](https://github.com/GuilhermeCampano/factory): open issues here and watch the crew build them.

It is shaped like [Saolora](https://github.com/GuilhermeCampano/saolora), the app the factory is meant to drive, so that every factory feature has something real to work on: a web app and an API with their own checks, a two-service dev stack, CI with an e2e job, and a `factory.json` that uses the factory's options. It stays dependency-free: plain JavaScript, `node:test`, and `@playwright/test` as the only dev dependency.

| Part | Where | Checks |
| --- | --- | --- |
| Web app | `index.html`, `src/*.js`, `config.js`, `dev.js` | `npm run test:web`, `npm run check` |
| API | `api/handler.js` (one `Request → Response` function), `api/server.js` (Node) | `npm run test:api`, `npm run check` |
| Both, in a browser | `e2e/*.spec.js` | `npm run e2e` |
| Factory artifacts | `docs/specs/`, `docs/epics/`, `docs/product/` | `scripts/factory.sh validate` |

## Run it

```sh
npm ci
npm run dev:stack            # web on http://localhost:5190, API on http://localhost:5191; Ctrl-C stops both
npm test                     # every unit test (web and API)
npm run e2e                  # the browser tests; starts its own stack on 5190 and 5191
```

Never use port 5173: that is the owner's. `PORT=5290 API_PORT=5291 npm run dev:stack` moves the stack.

Production is the web app on GitHub Pages, <https://guilhermecampano.github.io/factory-playground/>, deployed only from the factory's Deploy page or Actions → **Deploy web** (`pages-deploy.yml`, a `sha` input, an earlier one rolls back). Pages runs no API: `scripts/build-site.js` writes the two routes the page reads, `api/health` and `api/version`, as static answers.

The API answers `GET /api/health` and `GET /api/version` (the commit it runs, `null` in dev), with [problem details](https://www.rfc-editor.org/rfc/rfc9457) for anything else. The page's footer shows the version.

## Run the factory against it

The playground is pinned to one factory commit in `.factory-version`. `scripts/factory.sh` installs that commit once into `.factory-bin/` and runs it, so CI, the board and you all use the same factory. A scheduled workflow, **Factory bump**, moves the pin to the factory's newest `main` every morning in a PR. If that PR's `factory` check fails, the factory changed something the playground has to follow.

On a Mac with `gh auth login` done and Claude Code signed in:

```sh
git clone https://github.com/GuilhermeCampano/factory-playground && cd factory-playground
npm ci
scripts/factory.sh                       # the board, at http://localhost:4401 (factory.json `port`)
```

**Budgets and cards in flight are per machine.** `maxInFlight`, `dailyBudgetUsd` and `cardBudgetUsd` live in the gitignored `factory.local.json`, not in `factory.json`. Set them on the board's Settings page or in that file (`scripts/factory.sh settings` shows what each file sets). A fresh clone runs with no limits until you set them.

Then:

1. **Plan an epic.** `scripts/factory.sh idea "<the idea>"` opens your own Claude Code session on `/factory:idea`: forge, PRD, UX, mockups, architecture, stories. `scripts/factory.sh ready <slug>` checks the plan, and the hand-off creates an `epic` issue with one sub-issue per story.
2. **Watch the crew.** Turn **Auto** on. The Planner triages the Inbox and takes the top card (as many in flight as your `maxInFlight` allows). The card moves Plan → Build → Review → Verify → Merge. The Verifier starts the two services itself on free ports (`devServer.services`).
3. **Answer stops** on the board's **Your turn**, or with a comment on the issue.
4. **Merge** the PR once CI (`web`, `api`, `e2e`, `factory`) is green. The card moves to Done.
5. **Deploy** from the board's Deploy page (key 4): target **Web (GitHub Pages)**, production only. The factory runs `pages-deploy.yml` on the commit it showed, waits for `api/health`, and rolls back to the release before if the run fails.

Cards also show on GitHub user Project 9 (factory.json `project`), with Status following the station. `gh` needs the `project` scope once: `gh auth refresh -s project`.

To try an unmerged factory change here, run your clone instead of the pin: `FACTORY_BIN=../factory/dist/server.js scripts/factory.sh`. To pin another commit for one run, set `FACTORY_REF=<sha or branch>`.

What each factory feature uses in the playground, and what has been proven on it, is in [docs/factory-coverage.md](docs/factory-coverage.md).
