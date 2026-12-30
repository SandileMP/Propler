#!/usr/bin/env bash
# Daily copy of config, workspaces and decisions. An allowlist: session databases and
# auth files are left to the encrypted EFS backup.
set -uo pipefail
while true; do
  aws s3 sync --only-show-errors --no-follow-symlinks /home/node/.openclaw "s3://$BACKUP_BUCKET/$TENANT_ID/$SERVICE_ROLE/" \
    --exclude "*" --include "openclaw.json" --include "shared/*" --include "workspace-*" \
    --exclude "*.env" --exclude "*.pem" --exclude "*.key" --exclude "*/.git/*" --exclude "*/node_modules/*"
  sleep 86400
done
