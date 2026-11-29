#!/bin/sh
set -e

mkdir -p /app/data/uploads

echo "[Little K LMS] Syncing SQLite database schema..."
./node_modules/.bin/prisma db push --skip-generate

echo "[Little K LMS] Ensuring starter data & artwork..."
./node_modules/.bin/tsx prisma/seed.ts

echo "[Little K LMS] Starting Next.js on port ${PORT:-3000}..."
exec ./node_modules/.bin/next start -H 0.0.0.0 -p "${PORT:-3000}"
