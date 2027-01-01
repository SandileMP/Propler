#!/usr/bin/env bash
# First boot seeds config and workspaces. Existing files are never overwritten.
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

if [ "$SERVICE_ROLE" = builder ]; then
  agents="web-builder"
else
  agents="company-reg pm marketing seo social"
  [ -f "$state/shared/DECISIONS.md" ] || cp "$seed/DECISIONS.md" "$state/shared/DECISIONS.md"
fi
for agent in $agents; do
  mkdir -p "$state/workspace-$agent"
  [ -f "$state/workspace-$agent/SOUL.md" ] || cp "$seed/souls/$agent.md" "$state/workspace-$agent/SOUL.md"
done

# The marker is written last, so a failed first boot is retried.
if [ ! -f "$state/.seeded" ]; then
  overrides=$(aws dynamodb get-item --table-name "$TENANT_TABLE" --key "{\"tenant_id\":{\"S\":\"$TENANT_ID\"}}" --output json \
    | jq -c '(.Item.models.M // {}) | with_entries(.value = .value.S)')
  openclaw plugins install "npm:@openclaw/amazon-bedrock-provider@2026.11.35"
  rm -f "$state/openclaw.json"
  node /usr/local/lib/openclaw-render.mjs "$seed/openclaw.$SERVICE_ROLE.json" "$state/openclaw.json" "$overrides"
  touch "$state/.seeded"
fi
rm -rf "$seed"
# File tools no longer reach the shared folder; existing rules must name the tool instead.
sed -i 's#Read `~/.openclaw/shared/DECISIONS.md` before acting. You alone write it.#Call `read_decisions` before acting. You alone update it, with `write_decisions`.#
  s#Read `~/.openclaw/shared/DECISIONS.md` before acting.#Call `read_decisions` before acting.#' "$state"/workspace-*/SOUL.md

# Key-free web search (DuckDuckGo blocks cloud servers). A failed install is retried next boot.
if [ -f "$state/.parallel-installed" ] || openclaw plugins install "npm:@openclaw/parallel-plugin@2026.11.35"; then
  touch "$state/.parallel-installed"
  export WEB_SEARCH_PROVIDER=parallel-free
fi

# A replaced container has a new hostname, so Chromium refuses its predecessor's profile lock.
# Only one gateway ever uses this disk, so any lock found at boot is stale.
rm -f "$state"/browser/*/user-data/Singleton*

# Every boot: who may talk to the agents, and in which groups.
node /usr/local/lib/openclaw-channel.mjs "$state/openclaw.json"

if [ -n "${GITHUB_TOKEN:-}" ]; then
  git config --global credential.https://github.com.helper '!f() { echo username=x-access-token; echo "password=$GITHUB_TOKEN"; }; f'
fi

exec node /app/docker-entrypoint.mjs "$@"
