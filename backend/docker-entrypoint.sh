#!/bin/sh
set -e
# 1) database tables, 2) demo accounts + question bank (only when empty), 3) the API
npx prisma migrate deploy
if [ "${SKIP_SEED:-false}" != "true" ]; then
  node dist/scripts/seed.js
fi
exec "$@"
