#!/bin/bash
# Copies this server's secrets from Parameter Store into memory (/run). Nothing is written to disk.
set -euo pipefail
umask 077
mkdir -p /run/mail
aws ssm get-parameters-by-path --region "$AWS_REGION" --path /propler-mail --with-decryption --output json |
  jq -r '.Parameters[] | "\(.Name|split("/")|last)=\(.Value|@sh)"' > /run/mail/secrets.new
[ "$(wc -l < /run/mail/secrets.new)" -ge 4 ] || { echo "secrets missing in Parameter Store"; exit 1; }
mv /run/mail/secrets.new /run/mail/secrets
. /run/mail/secrets; . /opt/mail/mail.conf
printf 'STALWART_URL=http://stalwart:8080\nSTALWART_USER=admin@%s\nSTALWART_PASSWORD=%s\n' "$DOMAIN" "$ADMIN_PASSWORD" > /run/mail/cli.env
