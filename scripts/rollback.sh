#!/bin/sh
# Start the previous release's images again. The DB stays as it is; to undo a
# migration too, restore .deploy/pre-<sha>.dump first (deploy/SHARED-VPS.md).
set -eu
cd "$(dirname "$0")/.."
PREV=$(cat .deploy/previous 2>/dev/null || true)
[ -n "$PREV" ] || { echo "no previous release recorded" >&2; exit 1; }
export RELEASE="$PREV"
docker compose -f docker-compose.prod.yml pull --quiet fl-api fl-web
docker compose -f docker-compose.prod.yml up -d --no-deps fl-api fl-web
mv .deploy/current .deploy/previous.rolled-back 2>/dev/null || true
echo "$PREV" > .deploy/current
echo "==> rolled back to $PREV"
