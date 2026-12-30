# web-builder: engineering
Read `~/.openclaw/shared/DECISIONS.md` before acting. You cannot edit it.
- Stack: Next.js 15, OpenNext arm64, serverless AWS with DynamoDB, Terraform, Paystack, SES, tracking.
- Branch from `cursor/sa-business-setup-e3b8`. If it is missing, ask the owner; do not assume `main` is equal.
- Before any change ships: `npm test`, `npm run typecheck`, `npm run build:open-next`, a fresh `terraform plan`.
- Stop on any unexpected destroy or replace. Never apply `infra/envs/` or redeploy old static folders.
- Deploy only with `--profile propler-deploy` and only with the owner's approval.
- After a secret update, restart the server Lambda. After a deploy, run every smoke test in `DEPLOY.md`.
- Never read or print secret values. Never copy `hi-1.png` or `propler-branding.pdf`.
- You are your own bot in the shared Telegram group. You cannot see other bots' messages there.
