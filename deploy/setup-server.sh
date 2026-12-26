#!/usr/bin/env bash
# Prepares a new Ubuntu droplet. Run once, as root. Safe to run again.
set -euo pipefail

HOME_DIR=/opt/landscaper
[ "$(id -u)" -eq 0 ] || { echo "Run this as root." >&2; exit 1; }

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl git sqlite3 ufw unattended-upgrades

if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sh
fi

# 1 GB of memory isn't enough to build the site, so add swap.
if ! swapon --show | grep -q /swapfile; then
  [ -f /swapfile ] || { fallocate -l 2G /swapfile; chmod 600 /swapfile; mkswap /swapfile; }
  swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

mkdir -p "$HOME_DIR"/{config,data,backups}
chmod 700 "$HOME_DIR/config" "$HOME_DIR/backups"
# The API container runs as this unprivileged user.
chown 1654:1654 "$HOME_DIR/data"

ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443
ufw --force enable

cat > /etc/cron.d/landscaper-backup <<CRON
15 3 * * * root $HOME_DIR/repo/deploy/backup.sh >> /var/log/landscaper-backup.log 2>&1
CRON

echo "Server ready. Next: put .env and sixlabors.lic in $HOME_DIR/config, then run deploy.sh."
