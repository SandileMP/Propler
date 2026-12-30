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

- Two Slack apps with Socket Mode (hq and builder). One app cannot be shared: Slack would split events between the two.
- A Slack member ID and five channel IDs. A Tailscale auth key and tailnet name.

## Not built

- Google Ads and Search Console MCP servers: no server has been chosen or reviewed yet. GitHub MCP is also not configured.
- Multi-tenant ingress (ALB, CloudFront, Cognito). Resource names carry the tenant, but there is no toggle.
- The SES DKIM watch cron.

## Limits to know

- Inside `hq`, agents share one container. Per-agent tool and workspace rules are configuration, not isolation.
  `company-reg` can run shell commands, which can see the Slack and gateway tokens.
- "Only company-reg writes DECISIONS.md" is an instruction. The builder is technically read-only; other hq agents are not.
