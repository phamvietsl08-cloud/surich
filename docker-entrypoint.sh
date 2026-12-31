#!/bin/sh
set -e

echo "[Surich English LMS] Syncing PostgreSQL schema..."
./node_modules/.bin/prisma db push --skip-generate

echo "[Surich English LMS] Ensuring starter data..."
./node_modules/.bin/tsx prisma/seed.ts

echo "[Surich English LMS] Starting Next.js on port ${PORT:-3000}..."
exec ./node_modules/.bin/next start -H 0.0.0.0 -p "${PORT:-3000}"
