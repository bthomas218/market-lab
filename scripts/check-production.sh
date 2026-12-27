#!/usr/bin/env bash
set -euo pipefail
cd worker
origin=http://127.0.0.1:8799
wrangler=../node_modules/.bin/wrangler
"$wrangler" deploy --env production --dry-run
"$wrangler" dev --local --env production --port 8799 --ip 127.0.0.1 --var "ALLOWED_ORIGIN:$origin" &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
for attempt in {1..30}; do
  kill -0 "$pid"
  if curl -fs "$origin/api/health" >/dev/null; then
    node ../scripts/smoke.mjs "$origin"
    exit 0
  fi
  sleep 1
done
exit 1
