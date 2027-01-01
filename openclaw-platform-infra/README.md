# OpenClaw platform for Propler

`identity/` IAM Roles Anywhere (apply later). `platform/` AWS resources. `image/` runtime image.
`config/` OpenClaw config per service. `blueprints/` DECISIONS.md and SOUL.md files. `p0/` prepared, unapplied fixes.
`mail/` Propler's own mail server, with its own state and README.

## Shape

The owner talks to one Telegram bot, the lead (`company-reg`). It does personal and company work, and runs
`pm`, `marketing` and `seo` as background helpers (`sessions_spawn`). They have no Telegram bots of their own.

- `hq` (ECS on its own `t4g.medium`): the OpenClaw gateway. Holds the tokens, rules, decisions log and model access.
- `computer` (`platform/assistant.tf`, a second `t4g.medium`): every agent's shell, files and browser, as the
  unprivileged user `bot`. No secrets, no AWS credentials, reachable only from `hq` over SSH (OpenClaw's `ssh`
  sandbox backend). Each agent has its own folder, but they share one Linux user, so folders are not a wall.
- `builder` (Fargate, off): web-builder, the only task that can assume `propler-web-builder-deploy-role`.
- `social` has a `SOUL.md` and no agent.

Rules (`blueprints/souls/`) and config (`config/openclaw.hq.json`) are re-applied on every gateway start; the agents
cannot change them. "Ask before sending or spending" is an instruction in the lead's SOUL.md, not an enforced control.
`sandbox.prune` must stay at 0: the default deletes the agents' files after a day without use.
Scheduled work must be a main-session `systemEvent`: OpenClaw refuses `agentTurn` jobs when models use an AWS role.

`image/owner-plugin` gives the lead alone: `write_decisions`, `propler_status` (fixed read-only AWS checks), and
read-only Gmail and Calendar once connected. Sign-in codes and password resets are withheld, and web, shell, helper
and scheduling tools are blocked for the rest of any turn that read mail or calendar.
To connect Google: create a "Desktop app" OAuth client, save `hq/GOOGLE_CLIENT_ID` and `hq/GOOGLE_CLIENT_SECRET`, run
`scripts/google-connect.mjs`, save its output as `hq/GOOGLE_REFRESH_TOKEN`, set the String parameter
`settings/google_enabled` to `true`, then apply.

Terraform keeps the computer's CPU credits at `standard` so a runaway program cannot add cost; a newly built server
therefore starts slowly for its first hours unless credits are set to `unlimited` for a day.

## Order

1. State bucket `openclaw-tfstate-564663679712` exists (created 30 December 2026).
2. `cd platform`, copy `terraform.tfvars.example` to `terraform.tfvars`, fill it in, `terraform init`, `terraform apply`.
   Both services start at 0 tasks.
3. `aws codebuild start-build --region af-south-1 --project-name openclaw-image`
4. `scripts/put-secrets.sh` on your own machine.
5. Set `hq_desired_count = 1` and apply again. For development work:
   `aws ecs update-service --region af-south-1 --cluster openclaw-platform --service openclaw-propler-builder --desired-count 1`
6. After Google Ads access works, run `scripts/crons.sh` inside the hq container.

## You need

- A Tailscale auth key and tailnet name, and your WhatsApp number.

## Not built

- Google Ads and Search Console MCP servers: no server has been chosen or reviewed yet. GitHub MCP is also not configured.
- Multi-tenant ingress (ALB, CloudFront, Cognito). Resource names carry the tenant, but there is no toggle.
- The SES DKIM watch cron.

## Where state lives

`hq` runs on one `t4g.medium` with its own encrypted gp3 disk (`/data`), backed up daily. OpenClaw's state is
SQLite and needs a local disk; on EFS a start took about 16 minutes. `builder` still uses Fargate and EFS,
so it has the same problem and reads an EFS copy of `shared/DECISIONS.md` that `hq` no longer writes.
Move it to the server before using it.

## Limits to know

- One agent holds both personal and company context, so a malicious page that misled it could expose either.
  It cannot reach tokens, AWS credentials or Propler's live data.
- Helpers' files live on the computer's disk, backed up daily with AWS Backup.
