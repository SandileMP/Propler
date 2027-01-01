# Propler mail server

Stalwart (mail), Roundcube (webmail) and Caddy (HTTPS) on one `t4g.small` in af-south-1, in its own network and
its own Terraform state (`mail/terraform.tfstate`). About $25 a month.

- Webmail: https://webmail.propler.co.za. Own password, app passwords and two-step sign-in: https://mail.propler.co.za/account
- Mail apps: server `mail.propler.co.za`, IMAP 993 and SMTP 465, both SSL/TLS, full address as user name.
- Outgoing mail goes through Amazon SES, which signs it. SES has no SMTP address in Cape Town, so `files/ses-relay.py`
  passes mail to its web API with the server's own role, which can only send as `@propler.co.za`.
- Everyone's mail is on the `propler-mail-data` disk. Daily snapshots, 14 kept (Data Lifecycle Manager).

## Run it

1. `./make-secrets.sh` (first time only), then `terraform apply`. A new server has no processor credit: until its
   setup is done, give it `unlimited` credit or it takes about 10 minutes.
2. Secrets are in Parameter Store under `/propler-mail/`. The server copies them to memory at boot.
   `MAILBOX_*` are first passwords only: changing them later does nothing.
3. `receive_mail = false` removes the MX record, which stops incoming mail.

Any change under `files/` or `user-data.sh` **replaces the server** (a few minutes offline; other servers retry).
The mail disk and the address are kept. `setup.sh` re-applies its settings each time, so make lasting changes there.

There is no SSH. Use Session Manager, then `mailctl`, for example `mailctl query Account`. Admin pages are blocked from
the internet on purpose.

To restore: create a volume from a snapshot in the same zone, import it as `aws_ebs_volume.data`, apply.

## Know this

- A signed-in user can only send as their own address (`files/from.sieve`).
- Automatic DMARC/TLS reports are off, so that SES's reputation is not hurt by bounces.
- Updating Stalwart, Roundcube or Caddy means changing `files/images` (versions are pinned). Take a snapshot first:
  an older Stalwart may not read data written by a newer one. The operating system installs security updates itself.
- Reselling needs Stalwart Enterprise (customer admins, quotas, branding) and an SES identity per customer domain.
