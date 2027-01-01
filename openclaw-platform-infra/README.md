# OpenClaw platform for Propler

`identity/` IAM Roles Anywhere (apply later). `platform/` AWS resources. `image/` runtime image.
`config/` OpenClaw config per service. `blueprints/` DECISIONS.md and SOUL.md files. `p0/` prepared, unapplied fixes.

## Shape

- `hq` service (EC2): company-reg, pm, marketing, seo, and a daily backup container. Tailscale is off.
- `builder` service: web-builder only, with its own task role and volume. Start it when needed.
  It is the only task that can assume `propler-web-builder-deploy-role`.
- `social` has a `SOUL.md` and no agent.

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

## Telegram: one group, one bot per agent

1. In @BotFather, `/newbot` five times: lead, pm, marketing, seo, dev. Each username ends in `bot`.
2. For the lead bot only: `/setprivacy` > Disable, so it sees untagged messages.
3. Save each token as `TELEGRAM_BOT_TOKEN_<NAME>` (`scripts/put-secrets.sh` or Parameter Store).
4. Create a group and add all five bots.
5. Once running, message the lead bot privately. It replies with your numeric user ID.
   Save it, and the group's ID, as String parameters under `/openclaw/tenants/propler/settings/`
   (`owner_telegram_id`, `telegram_group_id`), then apply.

Untagged messages go to the lead. Tag another bot to reach it, or several for several answers.
You can also message any bot privately. Only your user ID can command them; bots are ignored.
`@dev` answers only while the builder is running; Telegram keeps undelivered messages for 24 hours.

## Personal assistant (own server)

`platform/assistant.tf` gives the assistant its own `t4g.medium`, disk, ECS cluster and IAM roles, so nothing it
does can reach Propler's agents, secrets or roles. Two containers run there:

- `gateway` (`image/assistant.sh`): OpenClaw, the Telegram token, the rules and the Google token. No shell for the bot.
- `computer` (`image/computer/`): the bot's shell, files and browser as the unprivileged user `bot`, with no
  secrets and no AWS credentials. Its home folder persists. OpenClaw reaches it over SSH (its `ssh` sandbox
  backend); the keys are made on the server's own disk at first boot and never leave it.

`config/openclaw.assistant.json` and `blueprints/souls/assistant.md` are re-applied on every gateway start; the
bot cannot change them. `sandbox.prune` must stay at 0: the default deletes its files after a day without use.
Terraform keeps CPU credits at `standard` so a runaway program cannot add cost; a newly built server therefore starts
slowly for its first hours unless credits are set to `unlimited` for a day.
The bot's own shell can do anything the internet allows, so "ask before sending or spending" is an instruction
in its SOUL.md, not an enforced control.

It runs when the String parameter `settings/assistant_enabled` is `true`. Its bot and Google values keep their
original names under `hq/`; only `assistant/OPENCLAW_GATEWAY_TOKEN` is separate.

### Gmail and Calendar

`image/assistant-plugin` adds read-only Gmail and Calendar. It withholds sign-in codes and password resets, and
blocks web, shell, scheduling and messaging tools for the rest of any turn that read them.
To connect: create a Google "Desktop app" OAuth client, save `hq/GOOGLE_CLIENT_ID` and
`hq/GOOGLE_CLIENT_SECRET`, run `scripts/google-connect.mjs`, save its output as `hq/GOOGLE_REFRESH_TOKEN`, set
the String parameter `settings/google_enabled` to `true`, then apply.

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

- Inside `hq`, agents share one container. Per-agent tool and workspace rules are configuration, not isolation.
  `company-reg` can run shell commands, which can see the gateway and bot tokens.
- "Only company-reg writes DECISIONS.md" is an instruction. The builder is technically read-only; other hq agents are not.
