#!/bin/bash
set -euo pipefail
dev=/dev/disk/by-id/nvme-Amazon_Elastic_Block_Store_${volume}
for i in $(seq 1 60); do [ -e "$dev" ] && break; sleep 5; done
blkid "$dev" || mkfs.xfs "$dev"
mkdir -p /data /opt/mail
echo "UUID=$(blkid -s UUID -o value "$dev") /data xfs defaults,nofail 0 2" >> /etc/fstab
mount /data

%{ for name, body in files ~}
base64 -d > /opt/mail/${name} <<< '${body}'
%{ endfor ~}
cat > /opt/mail/mail.conf <<'CONF'
${conf}
CONF
chmod 755 /opt/mail/*.sh /opt/mail/mailctl
ln -s /opt/mail/mailctl /usr/local/bin/mailctl

dnf install -y -q docker jq dnf-automatic python3-boto3 python3-pip
pip3 install -q --require-hashes --no-deps --target /opt/mail/py -r /opt/mail/requirements.txt
sed -i 's/^upgrade_type.*/upgrade_type = security/; s/^apply_updates.*/apply_updates = yes/' /etc/dnf/automatic.conf
mkdir -p /etc/systemd/system/docker.service.d
# Containers wait for the mail disk and for their secrets after a restart.
cat > /etc/systemd/system/mail-secrets.service <<'UNIT'
[Unit]
Description=Fetch mail secrets into memory
After=network-online.target data.mount
Requires=data.mount
Wants=network-online.target
Before=docker.service
[Service]
Type=oneshot
RemainAfterExit=yes
Environment=AWS_REGION=${region}
ExecStart=/opt/mail/fetch-secrets.sh
Restart=on-failure
RestartSec=10
[Install]
WantedBy=multi-user.target
UNIT
printf '[Unit]\nRequires=mail-secrets.service\nAfter=mail-secrets.service data.mount\n' > /etc/systemd/system/docker.service.d/mail.conf
cat > /etc/systemd/system/mail-certs.service <<'UNIT'
[Service]
Type=oneshot
ExecStart=/opt/mail/certs.sh
UNIT
cat > /etc/systemd/system/mail-certs.timer <<'UNIT'
[Timer]
OnBootSec=3min
OnUnitActiveSec=1h
[Install]
WantedBy=timers.target
UNIT
cat > /etc/systemd/system/ses-relay.service <<'UNIT'
[Unit]
Description=Passes outgoing mail to Amazon SES
After=docker.service
[Service]
Environment=AWS_DEFAULT_REGION=${region} PYTHONPATH=/opt/mail/py
ExecStart=/usr/bin/python3 /opt/mail/ses-relay.py
DynamicUser=yes
ProtectSystem=strict
ProtectHome=yes
Restart=always
RestartSec=3
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --now mail-secrets docker dnf-automatic.timer
/opt/mail/setup.sh
systemctl enable --now ses-relay
systemctl enable --now mail-certs.timer
for i in $(seq 1 30); do /opt/mail/certs.sh && break; sleep 10; done
