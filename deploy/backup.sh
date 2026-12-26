#!/usr/bin/env bash
# Daily database copy, kept for 30 days. Photos themselves live in R2.
set -euo pipefail

HOME_DIR=${LANDSCAPER_HOME:-/opt/landscaper}
TARGET="$HOME_DIR/backups/app-$(date +%F).db"

# .backup, not cp: it is safe while the site is running.
sqlite3 "$HOME_DIR/data/app.db" ".backup '$TARGET'"
# Makes the copy one self-contained file, with no -wal or -shm beside it.
sqlite3 "$TARGET" 'PRAGMA journal_mode=DELETE' >/dev/null
[ "$(sqlite3 "$TARGET" 'PRAGMA integrity_check')" = ok ] || { echo "Backup $TARGET is damaged" >&2; exit 1; }

rm -f "$TARGET-wal" "$TARGET-shm"

find "$HOME_DIR/backups" -name 'app-*.db' -mtime +30 -delete
echo "$(date -Is 2>/dev/null || date) saved $TARGET"
