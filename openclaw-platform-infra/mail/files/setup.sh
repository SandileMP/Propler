#!/bin/bash
# Starts the mail server and applies its settings. Safe to run again.
# Settings: /opt/mail/mail.conf. Secrets: /run/mail/secrets (memory only), written by fetch-secrets.sh.
set -euo pipefail
cd /opt/mail
. ./mail.conf; . ./images; . /run/mail/secrets
umask 077
install -d -m 0755 "$DATA"
install -d -o 2000 -g 2000 -m 0700 "$DATA/stalwart" "$DATA/stalwart/etc" "$DATA/stalwart/data" "$DATA/tls"
install -d -m 0700 "$DATA/caddy"
install -d -o 33 -g 33 -m 0700 "$DATA/roundcube" "$DATA/roundcube/db"

docker network inspect mail >/dev/null 2>&1 || docker network create --subnet 172.30.0.0/24 mail >/dev/null
LOG=(--log-driver json-file --log-opt max-size=20m --log-opt max-file=5)

ctl() { ./mailctl --no-color "$@"; }
first_id() { awk 'NR>1 && NF {print $1}' | head -1; }
start_stalwart() { # extra docker arguments
  docker rm -f stalwart >/dev/null 2>&1 || true
  docker run -d --name stalwart --hostname "$MAIL_HOST" --restart unless-stopped "${LOG[@]}" \
    --network mail --ip 172.30.0.10 --network-alias "$MAIL_HOST" --memory 1g --stop-timeout 60 \
    --cap-drop ALL --cap-add NET_BIND_SERVICE --security-opt no-new-privileges \
    -v "$DATA/stalwart/etc:/etc/stalwart" -v "$DATA/stalwart/data:/var/lib/stalwart" -v "$DATA/tls:/tls:ro" \
    -p "${BIND}25:25" -p "${BIND}465:465" -p "${BIND}993:993" "$@" "$STALWART_IMAGE" >/dev/null
  for _ in $(seq 30); do
    docker exec stalwart curl -fsS -o /dev/null http://127.0.0.1:8080/healthz/live 2>/dev/null && return
    sleep 1
  done
  docker logs --tail 30 stalwart; echo "Stalwart did not start"; exit 1
}
cli_env() { printf 'STALWART_URL=http://stalwart:8080\nSTALWART_USER=%s\nSTALWART_PASSWORD=%s\n' "$1" "$ADMIN_PASSWORD" > /run/mail/cli.env; }

# First start: an empty server in setup mode, with no mail port open to anyone useful.
if [ ! -f "$DATA/stalwart/.ready" ]; then
  printf 'STALWART_RECOVERY_ADMIN=setup:%s\n' "$ADMIN_PASSWORD" > /run/mail/recovery.env
  cli_env setup
  start_stalwart --env-file /run/mail/recovery.env
  if [ ! -f "$DATA/stalwart/etc/config.json" ]; then
    jq -n --arg h "$MAIL_HOST" --arg d "$DOMAIN" \
      '{defaultHostname:$h, defaultDomain:$d, requestTlsCertificate:false, generateDkimKeys:false, publishMx:false}' |
      ctl update Bootstrap --stdin >/dev/null
    start_stalwart --env-file /run/mail/recovery.env
  fi
  admin=$(ctl query Account --json | jq -r --arg a "admin@$DOMAIN" 'select(.emailAddress==$a)|.id' | head -1)
  jq -n --arg p "$ADMIN_PASSWORD" '{credentials:{"0":{"@type":"Password",secret:$p}}}' | ctl update Account "$admin" --stdin >/dev/null
  touch "$DATA/stalwart/.ready"
  rm -f /run/mail/recovery.env
fi
cli_env "admin@$DOMAIN"
start_stalwart

domain=$(ctl query Domain --json | jq -r --arg d "$DOMAIN" 'select(.name==$d)|.id')

# Certificate files shared by Caddy. A throwaway one is used until the real one exists.
if [ ! -s "$DATA/tls/mail.crt" ] && ! ./certs.sh --no-reload; then
  openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -days 30 -subj "/CN=$MAIL_HOST" \
    -addext "subjectAltName=DNS:$MAIL_HOST" -keyout "$DATA/tls/mail.key" -out "$DATA/tls/mail.crt" 2>/dev/null
  chown 2000:2000 "$DATA"/tls/mail.*
fi
cert=$(ctl query Certificate | first_id)
if [ -z "$cert" ]; then
  ctl create Certificate --json '{"certificate":{"@type":"File","filePath":"/tls/mail.crt"},"privateKey":{"@type":"File","filePath":"/tls/mail.key"}}' >/dev/null
  cert=$(ctl query Certificate | first_id)
fi
ctl update SystemSettings --json "{\"defaultCertificateId\":\"$cert\"}" >/dev/null

# Only what is used: 25, 465, 993, plus 8080 and 4190 inside the private container network.
for l in pop3s https; do
  id=$(ctl query NetworkListener --json | jq -r --arg n $l 'select(.name==$n)|.id'); [ -z "$id" ] || ctl delete NetworkListener --ids "$id" >/dev/null
done
ctl update Http --json '{"clientIpSource":"xForwardedFor","enableHsts":true}' >/dev/null
# Webmail and the web proxy share one address each for all users, so one person's typos must not ban everyone.
for ip in 172.30.0.11 172.30.0.12; do
  ctl query AllowedIp | grep -q "$ip" || ctl create AllowedIp --json "{\"address\":\"$ip\",\"reason\":\"own webmail and proxy\"}" >/dev/null
done

# Outgoing mail goes through Amazon SES, which signs it (DKIM). Port 25 out of AWS is blocked anyway.
# ses-relay.py on this server passes it on; the hop never leaves the machine.
relay='{"host":"172.30.0.1","port":2525,"protocol":"smtp","implicitTls":false,"allowInvalidCerts":false,"auth":{"@type":"None"}}'
id=$(ctl query MtaRoute --json | jq -r 'select(.name=="ses")|.id')
if [ -z "$id" ]; then jq '.name="ses"' <<<"$relay" | ctl create MtaRoute/Relay --stdin >/dev/null
else ctl update MtaRoute "$id" --stdin <<<"$relay" >/dev/null; fi
ctl update MtaOutboundStrategy --json "{\"route\":{\"match\":{\"0\":{\"if\":\"is_local_domain(rcpt_domain)\",\"then\":\"'local'\"}},\"else\":\"'ses'\"}}" >/dev/null
ctl update Domain "$domain" --json '{"dkimManagement":{"@type":"Manual"}}' >/dev/null

# Follow the sender's DMARC policy, and make the visible From match the signed-in account.
ctl update SenderAuth --json '{"dmarcVerify":{"match":{"0":{"if":"local_port == 25","then":"strict"}},"else":"disable"}}' >/dev/null
id=$(ctl query SieveSystemScript --json | jq -r 'select(.name=="from-header")|.id')
script=$(jq -Rs '{contents:., isActive:true}' < from.sieve)
if [ -z "$id" ]; then jq '.name="from-header"' <<<"$script" | ctl create SieveSystemScript --stdin >/dev/null
else ctl update SieveSystemScript "$id" --stdin <<<"$script" >/dev/null; fi
ctl update MtaStageData --json "{\"script\":{\"match\":{},\"else\":\"'from-header'\"}}" >/dev/null

# No automatic reports to strangers: they would go out through SES and hurt its reputation when they bounce.
ctl update DmarcReportSettings --json '{"aggregateSendFrequency":{"match":{},"else":"disable"},"failureSendFrequency":{"match":{},"else":"false"}}' >/dev/null
ctl update TlsReportSettings --json '{"sendFrequency":{"match":{},"else":"disable"}}' >/dev/null
for r in DkimReportSettings SpfReportSettings; do ctl update $r --json '{"sendFrequency":{"match":{},"else":"false"}}' >/dev/null; done

# First mailboxes. Existing ones are never changed, so a password someone chose is kept.
mailbox() { # name, description, password, aliases...
  local name=$1 desc=$2 pw=$3; shift 3
  ctl query Account --json | jq -e --arg a "$name@$DOMAIN" 'select(.emailAddress==$a)' >/dev/null && return
  jq -n --arg n "$name" --arg d "$domain" --arg t "$desc" --arg p "$pw" --args \
    '{name:$n, domainId:$d, description:$t, credentials:{"0":{"@type":"Password",secret:$p}},
      aliases:($ARGS.positional|to_entries|map({key:(.key|tostring),value:{name:.value,domainId:$d,enable:true}})|from_entries)}' "$@" |
    ctl create Account/User --stdin >/dev/null
  echo "created $name@$DOMAIN"
}
mailbox sandile "Sandile" "$MAILBOX_SANDILE_PASSWORD" postmaster abuse
mailbox support "Propler Support" "$MAILBOX_SUPPORT_PASSWORD"
start_stalwart

docker rm -f roundcube caddy >/dev/null 2>&1 || true
printf 'ROUNDCUBEMAIL_DES_KEY=%s\n' "$ROUNDCUBE_DES_KEY" > /run/mail/roundcube.env
docker run -d --name roundcube --restart unless-stopped "${LOG[@]}" --network mail --ip 172.30.0.11 --memory 400m \
  --env-file /run/mail/roundcube.env -e MAIL_HOST="$MAIL_HOST" -e TEST_CAFILE="${TEST_CAFILE:+/test-ca.crt}" \
  -e ROUNDCUBEMAIL_DEFAULT_HOST="ssl://$MAIL_HOST" -e ROUNDCUBEMAIL_DEFAULT_PORT=993 \
  -e ROUNDCUBEMAIL_SMTP_SERVER="ssl://$MAIL_HOST" -e ROUNDCUBEMAIL_SMTP_PORT=465 \
  -e ROUNDCUBEMAIL_USERNAME_DOMAIN="$DOMAIN" -e ROUNDCUBEMAIL_PLUGINS=archive,zipdownload,managesieve,markasjunk \
  -e ROUNDCUBEMAIL_UPLOAD_MAX_FILESIZE=25M -e ROUNDCUBEMAIL_DB_TYPE=sqlite \
  -v "$DATA/roundcube/db:/var/roundcube/db" -v /opt/mail/roundcube.php:/var/roundcube/config/propler.php:ro \
  ${TEST_CAFILE:+-v "$TEST_CAFILE:/test-ca.crt:ro"} "$ROUNDCUBE_IMAGE" >/dev/null
docker run -d --name caddy --restart unless-stopped "${LOG[@]}" --network mail --ip 172.30.0.12 --memory 200m \
  -e ACME_EMAIL="$ACME_EMAIL" -e DOMAIN="$DOMAIN" -e MAIL_HOST="$MAIL_HOST" -e WEBMAIL_HOST="$WEBMAIL_HOST" -e TLS_MODE="${TLS_MODE:-}" \
  -p "${BIND}80:80" -p "${BIND}443:443" \
  -v /opt/mail/Caddyfile:/etc/caddy/Caddyfile:ro -v "$DATA/caddy:/data" "$CADDY_IMAGE" >/dev/null
echo "mail server is up"
