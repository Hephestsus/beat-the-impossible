#!/bin/sh
set -e
echo "[entrypoint] applying database migrations..."
npx prisma migrate deploy
echo "[entrypoint] seeding game modes..."
node dist/seed.js
exec node dist/index.js
