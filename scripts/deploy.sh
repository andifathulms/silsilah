#!/bin/sh
# Deploy familylineage on the shared VPS. Run in /srv/familylineage.
#   sh scripts/deploy.sh            # origin/main
#   sh scripts/deploy.sh <sha|tag>
# Pulls CI-built images only (never builds here), dumps the DB, migrates with
# a one-off container, switches, smoke-checks, rolls back on failure, and
# removes our own old images. Never prunes shared Docker resources.
set -eu
cd "$(dirname "$0")/.."
dc() { docker compose -f docker-compose.prod.yml "$@"; }
mkdir -p .deploy

git fetch --quiet --tags origin
git checkout --quiet --detach "${1:-origin/main}"
NEW=$(git rev-parse HEAD)
PREV=$(cat .deploy/current 2>/dev/null || true)
echo "==> deploying $NEW (previous: ${PREV:-none})"

export RELEASE="$NEW"
if ! dc pull --quiet fl-api fl-web; then
  echo "!! images for $NEW are not in the registry yet — wait for CI's images job" >&2
  exit 3
fi

dc up -d --wait fl-db
echo "==> pre-deploy dump"
dc exec -T fl-db sh -c 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB"' > ".deploy/pre-$NEW.dump"

echo "==> migrate"
dc run --rm --no-deps fl-api python manage.py migrate --noinput

echo "==> switch"
dc up -d --no-deps fl-api fl-web

smoke() {
  for i in $(seq 1 30); do
    if dc exec -T fl-api python -c "import json,sys,urllib.request as u; r=json.load(u.urlopen(u.Request('http://127.0.0.1:8000/api/health/', headers={'Host': 'fl-api'}), timeout=3)); sys.exit(r['release'] != '$RELEASE')" 2>/dev/null \
      && dc exec -T fl-web wget -q -O /dev/null http://127.0.0.1:3000/ 2>/dev/null; then
      return 0
    fi
    sleep 2
  done
  return 1
}

if smoke; then
  [ -n "$PREV" ] && [ "$PREV" != "$NEW" ] && echo "$PREV" > .deploy/previous
  echo "$NEW" > .deploy/current
  echo "==> $NEW is live"
else
  echo "!! smoke check failed" >&2
  dc logs --tail=50 fl-api fl-web >&2 || true
  if [ -n "$PREV" ]; then
    echo "!! rolling back to $PREV (DB stays migrated; restore .deploy/pre-$NEW.dump if the old code can't run on it)" >&2
    RELEASE="$PREV" dc up -d --no-deps fl-api fl-web
  fi
  exit 1
fi

# Keep only current + previous of our own images.
KEEP="$NEW ${PREV:-}"
for repo in "${IMAGE_PREFIX:-$(grep -E '^IMAGE_PREFIX=' .env | cut -d= -f2)}-api" "${IMAGE_PREFIX:-$(grep -E '^IMAGE_PREFIX=' .env | cut -d= -f2)}-web"; do
  docker images "$repo" --format '{{.Tag}}' | while read -r tag; do
    case " $KEEP " in *" $tag "*) ;; *) docker rmi "$repo:$tag" >/dev/null 2>&1 || true ;; esac
  done
done
ls -1t .deploy/pre-*.dump 2>/dev/null | tail -n +6 | xargs -r rm -f
