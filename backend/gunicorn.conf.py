"""gunicorn for production (docker-compose.prod.yml).

The API shares a 2 vCPU VPS with dearguest and is capped at 512 MB, so the
worker count is fixed rather than derived from the CPU count."""
import os

bind = "0.0.0.0:8000"
worker_class = "gthread"
workers = int(os.environ.get("GUNICORN_WORKERS", 3))
threads = int(os.environ.get("GUNICORN_THREADS", 2))
timeout = 60  # GEDCOM import/export on big trees
graceful_timeout = 20
keepalive = 5
# Recycle workers now and then so a slow leak can't build up inside the cap.
max_requests = 1000
max_requests_jitter = 100
accesslog = None  # nginx logs requests
errorlog = "-"
