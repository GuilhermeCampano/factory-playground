# What the playground exercises

Every factory feature should have something in the playground to work on before the factory drives Saolora (epic [TRY](https://github.com/GuilhermeCampano/factory/issues/81)). This table says what each feature uses here and whether a real run has proven it yet. Update it in the same PR that adds a factory feature's setup here, and when a run proves one.

**Status:** *set up* means the playground has what the feature needs; *proven* links the run, PR or issue that showed it working with real agents and live GitHub; *waits* names what is missing.

| Factory feature | What it uses here | Status |
| --- | --- | --- |
| `factory validate` | CI job `factory`; specs in `docs/specs/` (carried to v1 with `factory migrate`) | set up |
| Pinned release, kept current | `.factory-version`, `scripts/factory.sh`, workflow **Factory bump** | set up |
| `setup`, scoped `verify` | `npm ci`; `npm run check` always, `test:web` on `src/**`, `test:api` on `api/**` | set up |
| Multi-service dev stack | `devServer.services`: `api` and `web`, each on a free port, wired by `{port:<name>}` | set up |
| Required checks, CI fix loop | `requiredChecks`: `web`, `api`, `e2e`, `factory` | set up; branch protection waits on the owner |
| Branch names | `{type}/{code}-{slug}` (Saolora's) | set up |
| Planner context | `context`: CLAUDE.md, `docs/product/`, `docs/ideas/` as archive | set up |
| Repo rules on every PR | `persistentFacts`: ports, no dependencies, logic in plain functions | set up |
| Repo review lens | `review.add`: `dependency-free` (`docs/review/dependency-free.md`) | set up |
| Evidence on the PR | `evidence.publish`: `board`, `pr` | set up |
| High-impact approval | `highImpact`: stored data, API routes, CI and deploy, factory.json | set up |
| Budgets, cards in flight | `dailyBudgetUsd` 10, `cardBudgetUsd` 5, `maxInFlight` 1 | set up |
| Owners | `owners`: GuilhermeCampano | set up |
| Idea → epic → stories | a seed epic through `factory idea`, `factory ready` and the hand-off | waits: seed epic |
| Features and journey runs | an epic feature with two or more stories | waits: seed epic |
| Hand-off workflows | a screenshot-baseline refresh before hand-off | waits: next PR |
| Deploys, health, version, rollback | a production-only deploy workflow to a throwaway target | waits: owner's pick of target |
| Projects mirror (OPS-06) | GitHub user Project 9 | waits: factory#170, and a run on the owner's Mac |
| Phone pushes | `FACTORY_NTFY_URL` on the owner's Mac | waits: a run on the owner's Mac |
| Live runs | none yet: the playground has no paid provider | not applicable yet |
| Release watcher, retro, change course | after the seed epic ships | waits: seed epic |
