#!/usr/bin/env bash
# Runs the factory release this playground is pinned to (.factory-version, a commit of
# GuilhermeCampano/factory), installed once per commit into .factory-bin/<sha>/.
#   scripts/factory.sh validate        check the artifacts, as CI does
#   scripts/factory.sh                 serve the board at http://localhost:4401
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
# One install at a time, and never half of one: a second run (the board and a `status` started together, or the
# Claude Code plugin's bin/factory) waits for the lock, and the install is built beside the final folder and renamed
# into place, so .factory-bin/<sha> is either complete or absent. A lock older than 10 minutes is from a killed run.
lock="$root/.factory-bin/.lock"
install() {
  mkdir -p "$root/.factory-bin"
  local waited=0
  until mkdir "$lock" 2>/dev/null; do
    if [[ -n "$(find "$lock" -maxdepth 0 -mmin +10 2>/dev/null)" ]]; then rmdir "$lock" 2>/dev/null || true; continue; fi
    (( waited++ == 0 )) && echo "Waiting for another run to install the factory…" >&2
    sleep 1
  done
  trap 'rm -rf "$lock" "${tmp:-}"' EXIT
  if [[ -x "$bin" && "$ref" =~ ^[0-9a-f]{40}$ ]]; then rm -rf "$lock"; trap - EXIT; return; fi # it did, while we waited
  echo "Installing the factory at $ref…" >&2
  tmp="$(mktemp -d "$root/.factory-bin/.install.XXXXXX")"
  (cd "$tmp" && echo '{"private":true}' > package.json \
    && npm install --no-audit --no-fund --loglevel=error "github:GuilhermeCampano/factory#$ref" >&2)
  rm -rf "$dir"
  mv "$tmp" "$dir"
  rm -rf "$lock"
  trap - EXIT
}
if [[ ! -x "$bin" || ! "$ref" =~ ^[0-9a-f]{40}$ ]]; then install; fi
exec "$bin" "$@"
