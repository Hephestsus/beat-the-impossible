#!/usr/bin/env bash
# Pull the latest code and rebuild. Migrations run automatically when the backend starts.
set -euo pipefail
cd "$(dirname "$0")/.."
git pull --ff-only
COMPOSE="docker compose"
[ -f nginx/ssl.conf ] && COMPOSE="docker compose -f docker-compose.yml -f docker-compose.ssl.yml"
$COMPOSE up -d --build
docker image prune -f
$COMPOSE ps
