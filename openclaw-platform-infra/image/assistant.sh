#!/usr/bin/env bash
# The personal assistant's gateway. Its rules and config come from the repository on every boot;
# its shell, files and browser live in the separate "computer" container, which cannot reach these.
set -euo pipefail
umask 077
state=/home/node/.openclaw
blueprints="s3://$BLUEPRINT_BUCKET/$TENANT_ID/v1"
mkdir -p "$state/workspace-assistant"

# First boot: bring over the files it had on the shared server.
if [ ! -f "$state/.moved" ]; then
  aws s3 cp --only-show-errors --recursive "s3://$BACKUP_BUCKET/$TENANT_ID/assistant/seed/" "$state/workspace-assistant/"
  touch "$state/.moved"
fi
if [ ! -f "$state/.plugins-installed" ]; then
  openclaw plugins install "npm:@openclaw/amazon-bedrock-provider@2026.11.35"
  touch "$state/.plugins-installed"
fi
if [ ! -f "$state/.parallel-installed" ]; then
  openclaw plugins install "npm:@openclaw/parallel-plugin@2026.11.35"
  touch "$state/.parallel-installed"
fi

aws s3 cp --only-show-errors "$blueprints/souls/assistant.md" "$state/workspace-assistant/SOUL.md"
aws s3 cp --only-show-errors "$blueprints/openclaw.assistant.json" /tmp/openclaw.assistant.json
jq --arg owner "${OWNER_TELEGRAM_ID:-}" 'if $owner == "" then . else
    .channels.telegram += {dmPolicy: "allowlist", allowFrom: [$owner]}
    | .commands.ownerAllowFrom = ["telegram:" + $owner] end' /tmp/openclaw.assistant.json > "$state/openclaw.json"

# The browser's control port is reachable only through this SSH tunnel.
while :; do
  ssh -N -i /run/computer/client -o UserKnownHostsFile=/run/computer/known_hosts -o StrictHostKeyChecking=yes \
    -o BatchMode=yes -o ExitOnForwardFailure=yes -o ServerAliveInterval=15 -o ConnectTimeout=10 \
    -p 2222 -L 127.0.0.1:18800:127.0.0.1:18800 bot@computer || true
  sleep 3
done &

exec node /app/docker-entrypoint.mjs "$@"
