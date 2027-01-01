#!/usr/bin/env bash
# Creates the mail server's secrets in Parameter Store. Skips any that exist; prints no values.
# Set AWS to use another AWS command.
set -euo pipefail
AWS=${AWS:-aws}
put() {
  tr -d '\n' | $AWS ssm put-parameter --region af-south-1 --name "/propler-mail/$1" --type SecureString \
    --key-id alias/openclaw-platform-kms --value file:///dev/stdin >/dev/null
  echo "saved $1"
}
have() { $AWS ssm get-parameter --region af-south-1 --name "/propler-mail/$1" --query Parameter.Name >/dev/null 2>&1; }
for n in ADMIN_PASSWORD:24 ROUNDCUBE_DES_KEY:12 MAILBOX_SANDILE_PASSWORD:9 MAILBOX_SUPPORT_PASSWORD:9; do
  have "${n%:*}" || openssl rand -hex "${n#*:}" | put "${n%:*}"
done
