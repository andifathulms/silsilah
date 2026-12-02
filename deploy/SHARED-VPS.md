# Deploying on the shared VPS

familylineage runs next to **dearguest** on one VPS (Tencent Lighthouse,
Jakarta: 2 vCPU, 3.6 GB RAM, 1.9 GB swap, 59 GB disk). dearguest serves live
wedding invitations, so the rules below protect it first.

## Rules

1. **Never build images on the server.** CI pushes `ghcr.io/andifathulms/silsilah-{api,web}:<sha>`; the server only pulls. No `--build`.
2. **Every container is capped** with `oom_score_adj: 500`, so the kernel kills ours before dearguest's:
   - fl-db: 384 MB (shared_buffers 96 MB, 30 connections);
   - fl-api: 512 MB (3 gunicorn workers × 2 threads);
   - fl-web: 512 MB and 1 CPU (Node heap 384 MB).

   Measured idle: about 260 MB in total.
3. **No host ports.** dearguest's nginx owns 80/443. We join its network (`dearguest_default`); fl-db stays off it.
4. **`fl-` prefix** on every service; compose project `familylineage`.
5. **Never** run `docker system prune` / `volume prune`. `scripts/deploy.sh` removes only our own old images.
6. **Don't touch `/srv/dearguest`**: its containers, `.env` and volumes. Changes to its nginx or compose go through the dearguest repo.

**Stop and ask** when any of these keeps happening:
- available RAM regularly under ~500 MB;
- swap use above a few hundred MB;
- load staying above 2.

The next step then is the 4 vCPU / 8 GB plan, not shrinking dearguest's limits.

## One-time setup

1. **GitHub.**
   - Add the repository variable `SITE_URL` (`https://jejaksilsilah.id`). It's baked into the web image.
   - Push to `main` and wait for the `images` job.
2. **Cloudflare R2.**
   - Create a private bucket `silsilah-media` and an API token scoped to it.
   - Photos are served through short-lived signed URLs, so the bucket stays private.
3. **DNS.** Add an A record for the domain pointing to `149.41.196.147`.
4. **Certificate.** From `/srv/dearguest`, using dearguest's certbot (it renews ours with the others):
   ```sh
   docker compose -f docker-compose.prod.yml run --rm --entrypoint certbot certbot certonly \
     --webroot -w /var/www/certbot -d <domain> -d www.<domain> --agree-tos --register-unsafely-without-email -n
   ```
5. **App folder:**
   ```sh
   sudo mkdir -p /srv/familylineage && sudo chown ubuntu: /srv/familylineage
   git clone https://github.com/andifathulms/silsilah.git /srv/familylineage
   cd /srv/familylineage
   cp deploy/prod.env.example .env && chmod 600 .env   # fill in every value
   ```
   `docker login ghcr.io` is already done for dearguest. If the packages belong to another account, log in with a `read:packages` token.
6. **First deploy and admin user:**
   ```sh
   sh scripts/deploy.sh
   RELEASE=$(cat .deploy/current) docker compose -f docker-compose.prod.yml exec fl-api python manage.py createsuperuser
   ```
7. **Route traffic.** This validates with `nginx -t`, then reloads; it never restarts dearguest's nginx:
   ```sh
   sh scripts/install-proxy.sh <domain>
   ```
8. **Backups.** Add a cron entry with `crontab -e`:
   ```
   45 2 * * * cd /srv/familylineage && sh scripts/backup.sh >> .deploy/backup.log 2>&1
   ```
   Backups are local only for now. Copy them off the box, for example with rclone to R2.
9. **Proposal digest.** Emails each tree's admin a daily summary of proposals waiting for them (needs the `EMAIL_*` values in `.env`). Add with `crontab -e`:
   ```
   0 7 * * * cd /srv/familylineage && RELEASE=$(cat .deploy/current) docker compose -f docker-compose.prod.yml exec -T fl-api python manage.py send_proposal_digest >> .deploy/digest.log 2>&1
   ```

## Day to day

| Task | Command (in `/srv/familylineage`) |
|---|---|
| Deploy | `sh scripts/deploy.sh [sha\|tag]`: pull, DB dump, migrate (one-off container), switch, smoke check, auto-rollback |
| Roll back | `sh scripts/rollback.sh` |
| Logs | `RELEASE=$(cat .deploy/current) docker compose -f docker-compose.prod.yml logs -f --tail=200 fl-api` |
| Memory | `docker stats --no-stream` (watch both apps) |
| Restore pre-deploy dump | `... exec -T fl-db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --no-owner' < .deploy/pre-<sha>.dump` |

## Routing

`deploy/familylineage.conf` is installed as `/srv/proxy-extra/familylineage.conf`:

- `/api/`, `/admin/` and `/django-static/` go to fl-api:8000;
- everything else goes to fl-web:3000.

proxy_pass uses a variable with Docker's resolver, so recreated containers don't cause 502s.
