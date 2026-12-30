# OpenClaw platform for Propler

`identity/` IAM Roles Anywhere (apply later). `platform/` AWS resources. `image/` runtime image.
`config/` OpenClaw config per service. `blueprints/` DECISIONS.md and SOUL.md files. `p0/` prepared, unapplied fixes.

## Shape

- `hq` service: company-reg, pm, marketing, seo, plus a Tailscale sidecar and a daily backup container.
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

## WhatsApp: one group

1. Create one group with only yourself in it.
2. In each container (ECS Exec): `openclaw channels login --channel whatsapp`, then scan the QR under
   WhatsApp > Linked devices. Each service is its own linked device.
3. In the hq container: `openclaw directory groups list --channel whatsapp`.
4. Put the ID in `whatsapp_group_id` and apply.

Start every message with a name: `@lead`, `@pm`, `@marketing`, `@seo`, `@dev`, or `@all` (all but dev).
Untagged messages are ignored. Replies start with `[name]`, so agents do not trigger each other.
`@dev` answers only while the builder service is running. Multi-agent groups are experimental in OpenClaw.

Private chats are disabled and agents have no `message` tool. The servers still hold your linked-device
session, which can read your chats: unlink the devices in WhatsApp to cut them off. The library is
unofficial and WhatsApp can ban a number that uses it. An idle linked device may be logged out after
about two weeks, so the builder may need relinking.

## Not built

- Google Ads and Search Console MCP servers: no server has been chosen or reviewed yet. GitHub MCP is also not configured.
- Multi-tenant ingress (ALB, CloudFront, Cognito). Resource names carry the tenant, but there is no toggle.
- The SES DKIM watch cron.

## Limits to know

- Inside `hq`, agents share one container. Per-agent tool and workspace rules are configuration, not isolation.
  `company-reg` can run shell commands, which can see the gateway token and the WhatsApp session.
- "Only company-reg writes DECISIONS.md" is an instruction. The builder is technically read-only; other hq agents are not.
