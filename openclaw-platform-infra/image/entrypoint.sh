#!/usr/bin/env bash
# Rules and config come from the repository on every boot; the agents cannot change them.
# Agents' shells, files and browser live on the separate "computer" server, reached over SSH.
set -euo pipefail
state=/home/node/.openclaw
umask 077

export AWS_CONFIG_FILE=/tmp/aws-config
{
  printf '[profile propler-readonly]\nregion = af-south-1\ncredential_source = EcsContainer\nrole_arn = %s\n' "$READONLY_ROLE_ARN"
  if [ -n "${DEPLOY_ROLE_ARN:-}" ]; then
    printf '[profile propler-deploy]\nregion = af-south-1\ncredential_source = EcsContainer\nrole_arn = %s\n' "$DEPLOY_ROLE_ARN"
  fi
} > "$AWS_CONFIG_FILE"

seed=$(mktemp -d)
aws s3 cp --only-show-errors --recursive "s3://$BLUEPRINT_BUCKET/$TENANT_ID/v1/" "$seed/"

agents="company-reg pm marketing seo"
if [ "$SERVICE_ROLE" = builder ]; then agents="web-builder"; fi
for agent in $agents; do
  mkdir -p "$state/workspace-$agent"
  cp "$seed/souls/$agent.md" "$state/workspace-$agent/SOUL.md"
done

plugin() { # Installed once. OpenClaw refuses to install over an existing copy, so look for one first.
  if [ -f "$state/.installed-$1" ] || compgen -G "$state/npm/projects/openclaw-$1-*" > /dev/null; then return 0; fi
  # A failed install must not stop the bot from starting; it is retried next boot.
  if openclaw plugins install "npm:@openclaw/$1@2026.11.35"; then touch "$state/.installed-$1"; fi
}

if [ "$SERVICE_ROLE" = hq ]; then
  [ -f "$state/shared/DECISIONS.md" ] || cp "$seed/DECISIONS.md" "$state/shared/DECISIONS.md"

  # Once: the lead takes over the personal assistant's files and the owner's handoff document.
  lead="$state/workspace-company-reg"
  if [ ! -f "$state/.single-bot" ]; then
    cp "$state/openclaw.json" "$state/openclaw.json.before-single-bot" 2>/dev/null || true
    for part in cv memory; do
      if [ -d "$state/workspace-assistant/$part" ]; then cp -rn "$state/workspace-assistant/$part" "$lead/"; fi
    done
    for file in "$state"/media/inbound/propler-claude-handoff*.md; do
      if [ -f "$file" ]; then cp -n "$file" "$lead/propler-claude-handoff.md"; fi
    done
    touch "$state/.single-bot"
  fi
  plugin parallel-plugin

  # The key leaves the environment before the gateway starts.
  mkdir -p /tmp/computer
  printf '%s\n' "$COMPUTER_SSH_KEY" > /tmp/computer/client
  printf '%s\n' "$COMPUTER_HOST_KEY" > /tmp/computer/known_hosts
  unset COMPUTER_SSH_KEY
  # The browser's control port is reachable only through this tunnel.
  while :; do
    ssh -N -i /tmp/computer/client -o UserKnownHostsFile=/tmp/computer/known_hosts -o StrictHostKeyChecking=yes \
      -o BatchMode=yes -o ExitOnForwardFailure=yes -o ServerAliveInterval=15 -o ConnectTimeout=10 \
      -p 2222 -L 127.0.0.1:18800:127.0.0.1:18800 bot@computer || true
    sleep 3
  done &
fi

plugin amazon-bedrock-provider
overrides=$(aws dynamodb get-item --table-name "$TENANT_TABLE" --key "{\"tenant_id\":{\"S\":\"$TENANT_ID\"}}" --output json \
  | jq -c '(.Item.models.M // {}) | with_entries(.value = .value.S)')
node /usr/local/lib/openclaw-render.mjs "$seed/openclaw.$SERVICE_ROLE.json" "$state/openclaw.json" "$overrides"
rm -rf "$seed"

if [ -n "${GITHUB_TOKEN:-}" ]; then
  git config --global credential.https://github.com.helper '!f() { echo username=x-access-token; echo "password=$GITHUB_TOKEN"; }; f'
fi

exec node /app/docker-entrypoint.mjs "$@"
