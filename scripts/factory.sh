#!/usr/bin/env bash
# Runs the factory release this playground is pinned to (.factory-version, a commit of
# GuilhermeCampano/factory), installed once per commit into .factory-bin/<sha>/.
#   scripts/factory.sh validate        check the artifacts, as CI does
#   scripts/factory.sh                 serve the board at http://localhost:4400
#   scripts/factory.sh idea "…"        plan an epic
# FACTORY_BIN=/path/to/factory/dist/server.js runs a local clone instead (to try an unmerged
# factory change against the playground); FACTORY_REF=<sha|branch> installs another commit.
# Installed with `npm install`, not `npx github:…`: npm 10.9's npx fails on a git package
# that builds itself ("GitFetcher requires an Arborist constructor").
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
if [[ -n "${FACTORY_BIN:-}" ]]; then exec node "$FACTORY_BIN" "$@"; fi
ref="${FACTORY_REF:-$(tr -d '[:space:]' < .factory-version)}"
dir="$root/.factory-bin/${ref//\//_}"
bin="$dir/node_modules/.bin/factory"
if [[ ! -x "$bin" || ! "$ref" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Installing the factory at $ref…" >&2
  rm -rf "$dir" && mkdir -p "$dir"
  (cd "$dir" && echo '{"private":true}' > package.json \
    && npm install --no-audit --no-fund --loglevel=error "github:GuilhermeCampano/factory#$ref" >&2)
fi
exec "$bin" "$@"
