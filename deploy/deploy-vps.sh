#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Deployment Script — Target VPS: maisarinalvin (Ubuntu 24.04 LTS | 40 GB NVMe)
# Stack: Node.js 22 LTS + pnpm + PostgreSQL 16 + Redis + Nginx + Systemd
# ==============================================================================

APP_DIR="/var/www/portfolioku"
ENV_FILE="/etc/portfolioku/portfolioku.env"

cd "$APP_DIR"

echo "[1/5] Installing dependencies via pnpm..."
pnpm install --frozen-lockfile

echo "[2/5] Loading production env & running immutable PostgreSQL 16 migrations..."
set -a
# shellcheck disable=SC1090
source "$ENV_FILE"
set +a
pnpm db:migrate

echo "[3/5] Cleaning stale cache & building Next.js 16 Standalone (max-old-space-size=1536)..."
rm -rf .next
NODE_OPTIONS="--max-old-space-size=1536" pnpm build

echo "[4/5] Verifying standalone artifacts & setting www-data permissions..."
test -f ".next/standalone/server.js"
test -d ".next/standalone/.next/static"
test -d ".next/standalone/public"
chown -R www-data:www-data .next

echo "[5/5] Restarting systemd service..."
systemctl restart portfolioku.service
systemctl status portfolioku.service --no-pager -l
