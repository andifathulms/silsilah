#!/bin/sh
# Nightly DB dump (cron, deploy/SHARED-VPS.md). Local copies only; push them
# offsite (e.g. rclone to R2) — the VPS disk is a single point of failure.
set -eu
cd "$(dirname "$0")/.."
KEEP_DAYS=$(grep -E '^BACKUP_KEEP_DAYS=' .env | cut -d= -f2); KEEP_DAYS=${KEEP_DAYS:-14}
mkdir -p .deploy/backups
out=".deploy/backups/fl-$(date +%Y%m%d-%H%M).dump"
RELEASE=$(cat .deploy/current) docker compose -f docker-compose.prod.yml exec -T fl-db \
  sh -c 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB"' > "$out.tmp"
mv "$out.tmp" "$out"
find .deploy/backups -name 'fl-*.dump' -mtime +"$KEEP_DAYS" -delete
echo "backup: $out ($(du -h "$out" | cut -f1))"
# Tell the backoffice (/staf/sistem); a failure here never fails the backup.
RELEASE=$(cat .deploy/current) docker compose -f docker-compose.prod.yml exec -T fl-api \
  python manage.py note_backup --file "$(basename "$out")" --bytes "$(wc -c < "$out" | tr -d ' ')" >/dev/null 2>&1 || true
