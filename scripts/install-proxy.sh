#!/bin/sh
# Install our site into dearguest's nginx: sh scripts/install-proxy.sh <domain>
# Validates before reloading; removes our file again if nginx rejects it, so
# a bad config can never break dearguest's next nginx start.
set -eu
cd "$(dirname "$0")/.."
DOMAIN=${1:?usage: install-proxy.sh <domain>}
[ -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ] 2>/dev/null || \
  docker exec dearguest-nginx-1 test -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" || \
  { echo "no certificate for $DOMAIN yet — issue it first (deploy/SHARED-VPS.md step 4)" >&2; exit 1; }
sed "s/example\.id/$DOMAIN/g" deploy/familylineage.conf > /srv/proxy-extra/familylineage.conf
cp deploy/fl-proxy-headers /srv/proxy-extra/fl-proxy-headers
if docker exec dearguest-nginx-1 nginx -t; then
  docker exec dearguest-nginx-1 nginx -s reload
  echo "==> https://$DOMAIN is routed to familylineage"
else
  rm -f /srv/proxy-extra/familylineage.conf
  echo "!! nginx rejected the config; removed it, dearguest untouched" >&2
  exit 1
fi
