#!/usr/bin/env bash
# Builds and starts the version currently checked out. Run on the server, after
# git pull. The old version keeps serving until the new one has finished building.
set -euo pipefail

export LANDSCAPER_HOME=${LANDSCAPER_HOME:-/opt/landscaper}
cd "$(dirname "$0")/.."

for file in .env sixlabors.lic; do
  [ -s "$LANDSCAPER_HOME/config/$file" ] || { echo "Missing $LANDSCAPER_HOME/config/$file" >&2; exit 1; }
done
[ -f "$LANDSCAPER_HOME/data/app.db" ] && command -v sqlite3 >/dev/null && ./deploy/backup.sh

compose() { docker compose --env-file "$LANDSCAPER_HOME/config/.env" "$@"; }

# One at a time: building both together is too much for a 1 GB server.
compose build api
compose build web
compose up -d

echo "Waiting for the site..."
for _ in $(seq 30); do
  if compose exec -T web wget -qO- http://api:8080/api/health >/dev/null 2>&1; then
    docker image prune -f >/dev/null
    echo "Deployed."
    exit 0
  fi
  sleep 2
done

echo "The API did not start. Its last messages:" >&2
compose logs --tail 40 api >&2
exit 1
