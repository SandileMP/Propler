#!/bin/sh
set -eu

if [ -z "${DATABASE_URL:-}" ] && [ -n "${DB_HOST:-}" ]; then
  user="${DB_USER:-}"
  password="${DB_PASSWORD:-}"
  if [ -z "$user" ] || [ -z "$password" ]; then
    echo "DB_USER and DB_PASSWORD are required when DATABASE_URL is composed at start" >&2
    exit 1
  fi
  encoded_user=$(node -e 'process.stdout.write(encodeURIComponent(process.argv[1]))' "$user")
  encoded_password=$(node -e 'process.stdout.write(encodeURIComponent(process.argv[1]))' "$password")
  export DATABASE_URL="postgresql://${encoded_user}:${encoded_password}@${DB_HOST}:${DB_PORT:-5432}/${DB_NAME:-propler}"
fi

if [ "${1:-}" = "migrate" ] || [ "${RUN_MIGRATIONS:-}" = "1" ]; then
  node scripts/migrate.mjs
  if [ "${1:-}" = "migrate" ]; then
    exit 0
  fi
fi

exec node server.js
