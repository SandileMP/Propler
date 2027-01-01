#!/bin/bash
# Gives Stalwart a copy of the certificate Caddy obtained. Runs every hour; does nothing when unchanged.
set -euo pipefail
. /opt/mail/mail.conf
src=$(find "$DATA/caddy" -name "$MAIL_HOST.crt" | head -1)
[ -n "$src" ] && [ -s "${src%.crt}.key" ] || { echo "no certificate yet"; exit 1; }
dst=$DATA/tls
if ! cmp -s "$src" "$dst/mail.crt"; then
  install -o 2000 -g 2000 -m 0600 "${src%.crt}.key" "$dst/mail.key"
  install -o 2000 -g 2000 -m 0644 "$src" "$dst/mail.crt"
  if [ "${1:-}" != --no-reload ]; then /opt/mail/mailctl create Action/ReloadTlsCertificates; fi
fi
