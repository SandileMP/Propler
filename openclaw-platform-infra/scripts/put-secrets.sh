#!/usr/bin/env bash
# Run on your own machine. Prompts for each secret; nothing is echoed or stored locally.
set -euo pipefail
put() {
  local value
  read -rsp "$1 (Enter to skip): " value; echo
  [ -n "$value" ] || return 0
  printf '%s' "$value" | aws ssm put-parameter --region af-south-1 --name "/openclaw/tenants/propler/$1" \
    --type SecureString --key-id alias/openclaw-platform-kms --overwrite --value file:///dev/stdin >/dev/null
}
for n in hq/SLACK_BOT_TOKEN hq/SLACK_APP_TOKEN hq/OPENCLAW_GATEWAY_TOKEN hq/TS_AUTHKEY \
         builder/SLACK_BOT_TOKEN builder/SLACK_APP_TOKEN builder/OPENCLAW_GATEWAY_TOKEN builder/GITHUB_TOKEN; do
  put "$n"
done
