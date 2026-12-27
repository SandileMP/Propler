# Propler production infrastructure

Terraform for Sandile Phensulo's AWS account `564663679712`. Nothing in this directory has been applied.

The application, database and uploaded documents stay in `af-south-1` (Cape Town). The stack does not register `propler.co.za` and does not create the hosted zone. The hosted zone is read by name only when `hosted_zone_lookup` or `dns_enabled` is true. Leave lookup off while Route 53 registration is still processing.

EventBridge Scheduler posts the daily reminder job to `/api/internal/reminders`. GuardDuty Malware Protection stays off until `enable_guardduty_malware` is set. The task sends OpenTelemetry traces to an ADOT sidecar, which exports to X-Ray. Nothing in this directory has been applied.

## Layout

| Path | Purpose |
| --- | --- |
| `bootstrap/` | State bucket with versioning, encryption, public-access block and native S3 lock support |
| `modules/` | Network, KMS, database, documents, email, secrets, edge, compute, observability, CI/CD |
| `envs/prod/` | Production root module. State key `prod/terraform.tfstate` |
| `envs/staging/` | How to add staging later. Not applied |

Copy `envs/prod/terraform.tfvars.example` to `terraform.tfvars` before a real plan. Do not commit `terraform.tfvars`.

## Architecture

- ECS Fargate on ARM, 0.5 vCPU and 1 GB, behind an Application Load Balancer.
- RDS PostgreSQL `db.t4g.micro`, encrypted, private subnets, not publicly accessible. Master password is the RDS-managed Secrets Manager secret.
- S3 bucket for identity documents: SSE-KMS, bucket keys, public access blocked, versioning, lifecycle expiry of noncurrent versions, TLS-only bucket policy.
- The app writes documents through `src/lib/documents`. Local runs keep bytes in Postgres. When `DOCUMENT_STORAGE=s3`, the server stores objects in S3 and can also issue a 5-minute presigned PUT.
- SES domain identity for `propler.co.za`, with a custom MAIL FROM domain `mail.propler.co.za`.
- Planned inbound route for `support@propler.co.za`: SES receipt rule in `af-south-1`, encrypted S3 storage for 7 days, and Lambda forwarding to `sandilephensulo@gmail.com`. The MX record stays unpublished.
- Paystack keys and `FIELD_ENCRYPTION_KEY` live in Secrets Manager and are injected into the task at start.
- CloudWatch alarms publish to an SNS email topic. An AWS Budget watches monthly cost.
- GitHub Actions assumes IAM roles through OIDC. There are no long-lived access keys.

Launch size is one Fargate task. Autoscaling can add a second task when CPU stays above 60 percent. The first production apply should keep `desired_count = 0` until an image exists in ECR.

## Why this compute and database

App Runner has no endpoint in `af-south-1`. Amplify Hosting has no endpoint in `af-south-1`. Either one would put the Next.js server outside South Africa.

Lambda in Cape Town can run the API, but this app is a long-lived Next.js server with Postgres connections, file handling and Paystack callbacks. Fargate keeps that process model and stays in region. ARM is the cheaper Fargate CPU in the Cape Town price list: `$0.04372` per vCPU-hour and `$0.0048` per GB-hour, against `$0.0546` and `$0.0060` for x86.

RDS `db.t4g.micro` is `$0.021` per hour, about `$15.33` for 730 hours, plus `$0.151` per GB-month of gp3. Aurora PostgreSQL Serverless v2 is available in Cape Town, including PostgreSQL 16. Its standard rate is `$0.16` per ACU-hour. A 0.5 ACU floor is about `$58.40` per month before storage, so it is the more expensive idle choice. Move to Aurora Serverless v2, or to `db.t4g.small` and Multi-AZ, when connection count or CPU stays high. The scale path from this stack is a variable change, then Multi-AZ, then Aurora if the load is bursty.

## Network and NAT

There is no NAT gateway. A Cape Town NAT gateway is `$0.057` per hour, about `$41.61` per month, plus `$0.057` per GB processed.

Fargate tasks run in public subnets with public IPv4 addresses so they can pull images, write logs, read secrets and call Paystack and SES. The task security group accepts port 3000 only from the load balancer. RDS stays in private subnets and accepts 5432 only from the task security group. An S3 gateway endpoint is attached to both route tables; gateway endpoints have no hourly charge.

The tradeoff is that tasks have public addresses. Inbound traffic is still closed by the security group. Interface endpoints for ECR, logs, Secrets Manager, KMS and SES would remove that exposure, but each endpoint costs `$0.01309` per hour in each AZ. Two AZs and those services cost more than one NAT gateway. The later hardening step is private tasks plus either one NAT gateway or the interface endpoints, chosen after traffic is known.

Public IPv4 addresses are charged at `$0.005` per hour. The launch estimate counts two load balancer addresses and one task address.

## Region choices and exceptions

| Item | Region | Why |
| --- | --- | --- |
| VPC, ALB, ECS, RDS, S3 documents, SES sending and receiving, inbound-mail S3 and Lambda, Secrets Manager, KMS, CloudWatch, SNS, ECR, ACM for the load balancer | `af-south-1` | POPIA residency for app, database, documents and inbound support mail. AWS lists `inbound-smtp.af-south-1.amazonaws.com` as an email receiving endpoint. |
| ACM certificate | `af-south-1` | The certificate is attached to the regional load balancer. CloudFront is not used, so no `us-east-1` certificate is required. If CloudFront is added later, that certificate must be requested in `us-east-1`. CloudFront is a global edge network, so it is left out of the launch path to keep request handling in Cape Town. |
| Route 53 | Global | DNS is a global service. The hosted zone is read, not created. Query data is not the application database. |
| IAM, STS, GitHub OIDC | Global | Identity is not regional. |
| AWS Budgets | Global | The Budgets API is not a Cape Town resource. It stores budget configuration and spend totals, not customer documents. |
| Terraform state bucket | `af-south-1` | State can contain resource metadata. It stays in Cape Town. |

`af-south-1` is an opt-in region. It must be enabled on the account before apply.

Until `dns_enabled` is true, the load balancer listens on HTTP only and the certificate stays pending. That is deliberate: the domain zone is looked up only after it exists, and current MX, SPF, DKIM and DMARC records must be inventoried before this stack writes DNS.

## DNS

`propler.co.za` is delegated to Route 53. `hosted_zone_lookup` defaults to false. When lookup or `dns_enabled` is true, the stack reads the zone by `domain_name`, unless `hosted_zone_id` is set. It never calls RegisterDomain and never creates a hosted zone.

Read-only public DNS lookup on 27 December 2026, using Cloudflare and Google DNS-over-HTTPS. The VM resolver returned different apex addresses and empty NS answers, so those local answers were not used.

| Name | Type | Result |
| --- | --- | --- |
| `propler.co.za` | NS | `ns-1080.awsdns-07.org`, `ns-1540.awsdns-00.co.uk`, `ns-350.awsdns-43.com`, `ns-665.awsdns-19.net` |
| `propler.co.za` | A | `3.162.112.28`, `3.162.112.46`, `3.162.112.96`, `3.162.112.124` |
| `www.propler.co.za` | A | same four addresses |
| `propler.co.za` | MX | no answer |
| `propler.co.za` | TXT / SPF | no answer |
| `_dmarc.propler.co.za` | TXT | NXDOMAIN |
| `mail.propler.co.za` | MX, TXT | NXDOMAIN |
| `google`, `default`, `selector1`, `selector2`, `k1`, `s1`, `s2`, `amazonses` under `_domainkey.propler.co.za` | TXT or CNAME | NXDOMAIN |

No MX, SPF, DKIM or DMARC record was found. This stack still does not overwrite those records. The inbound MX resource uses `allow_overwrite = false`, so apply fails if an MX record appears later. `dns_enabled` and `inbound_mx_enabled` both stay false until Sandile approves DNS writes. Re-run the lookup immediately before any MX change.

DNS writes, once enabled:

- ACM validation records
- alias records for the apex and `www`
- SES DKIM CNAMEs
- MAIL FROM MX and SPF on `mail.propler.co.za`
- DMARC `p=none` on `_dmarc.propler.co.za`
- apex MX `10 inbound-smtp.af-south-1.amazonaws.com`, only when `inbound_mx_enabled` is also true

Apex SPF is not written by this stack. Forwarding sends through the SES API, so an apex SPF record is not required for the forward itself. Do not add or replace SPF, DKIM or DMARC until the inventory is repeated.

## Inbound support mail

`support@propler.co.za` does not have a mailbox yet. The Terraform module `infra/modules/inbound-mail` plans, and does not apply:

- an SES receipt rule set and a receipt rule for `support@propler.co.za`
- an S3 bucket encrypted with a dedicated KMS key, public access blocked, objects deleted after 7 days
- a Lambda function that forwards the stored message to `sandilephensulo@gmail.com`
- the apex MX record, created only when both DNS flags are true

AWS documentation checked on 27 December 2026 lists Africa (Cape Town) `af-south-1` in the Email Receiving endpoints table, with endpoint `inbound-smtp.af-south-1.amazonaws.com`. The same page says SES does not support email receiving in GovCloud. Cape Town is not in that exclusion. An out-of-region receiving exception is not required on the current endpoint list. The module refuses any region other than `af-south-1`.

SES receiving resources, including the Lambda function, stay in the same region as the receiving endpoint. The S3 bucket is in `af-south-1` as well.

POPIA: storing the inbound copy in Cape Town keeps that processing in South Africa. Forwarding a copy to Gmail sends the message content to Google, which is a cross-border transfer under POPIA section 72. The privacy notice says the support mailbox is not live yet and that a later forward leaves South Africa. WhatsApp on the published number is also processed outside this AWS account. Sandile needs to accept the Gmail forward, or choose a mailbox that does not copy mail to a personal Gmail inbox, before apply.

Until SES production access is granted, SES can send the forward only to a verified address. `sandilephensulo@gmail.com` must be verified in `af-south-1` before the forward can deliver. The domain identity must also be verified before SES will receive mail for it.

Only one receipt rule set can be active in a region. Before apply, list any existing rule set in `af-south-1`. This change does not call AWS.

### Alternatives

These are options if the Gmail forward is not accepted. None of them has been set up. Prices were read on 27 December 2026.

| Option | What it does | Published cost | Residency note |
| --- | --- | --- | --- |
| SES receiving in Cape Town, forward to Gmail | Planned route above | About `$1.05` a month at launch volume, mostly the KMS key. See the cost table. | Stored copy stays in Cape Town. The Gmail copy leaves South Africa. |
| Google Workspace Business Starter | Real mailbox for `support@propler.co.za` | Google's pricing page showed `$7` per user per month on the annual plan, and an introductory `$4.90` for new customers for 12 months. The flexible plan is listed at `$8.40` per user per month. | Google processes the mailbox. Data-region controls are an Enterprise feature. This still needs MX records, and those must not be published without a fresh DNS inventory. |
| Cloudflare Email Routing | Forwards the address to another inbox | Cloudflare's product page describes Email Routing as free. | Forwarding is processed by Cloudflare, outside South Africa. It also expects Cloudflare DNS, which would replace the current Route 53 delegation. Do not switch DNS without approval. |
| ImprovMX | Forwards the address to another inbox | ImprovMX pricing lists a free plan, then `$9` and `$24` plans. | Forwarding is processed by ImprovMX, outside South Africa. It needs MX records and the same DNS approval. |

A Workspace mailbox avoids the personal Gmail forward, but it does not by itself keep mail in South Africa.

## Launch cost estimate

Assumptions: 730 hours, one Fargate task at 0.5 vCPU and 1 GB, one load balancer averaging 1 LCU, three public IPv4 addresses, `db.t4g.micro` with 20 GB gp3, 5 GB of documents, 1 GB of ECR images, four secrets, the app and state KMS keys, nine alarms, 1 GB of log ingest, 500 outbound emails, 200 inbound support messages, 10 GB of internet egress, and the existing hosted zone. No free-tier credit is applied. Prices are on-demand USD from the public AWS Price List for `af-south-1`, published between 10 and 24 December 2026, plus the Route 53 hosted-zone price.

| Item | Monthly USD |
| --- | ---: |
| Fargate ARM vCPU | 15.96 |
| Fargate ARM memory | 3.50 |
| Load balancer hours | 21.90 |
| Load balancer capacity, 1 LCU | 6.93 |
| Public IPv4, 3 addresses | 10.95 |
| RDS `db.t4g.micro` | 15.33 |
| RDS gp3, 20 GB | 3.02 |
| S3 Standard, 5 GB | 0.14 |
| ECR storage, 1 GB | 0.10 |
| Secrets Manager, 4 secrets | 1.60 |
| KMS customer-managed keys, app and state | 2.00 |
| CloudWatch alarms, 9 | 0.90 |
| Log ingest, 1 GB | 0.68 |
| Log storage, 1 GB | 0.04 |
| SES, 500 recipients | 0.05 |
| Internet egress, 10 GB | 1.54 |
| Route 53 hosted zone | 0.50 |
| Inbound SES, 200 messages | 0.02 |
| Inbound forward sends, 200 | 0.02 |
| Inbound S3 and Lambda, launch volume | 0.01 |
| Inbound mail KMS key | 1.00 |
| **Estimated total** | **86.19** |

Sources:

- Fargate, RDS, load balancer, VPC, S3, Secrets Manager, KMS, SES, CloudWatch, ECR and data transfer: `https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/<offer>/current/af-south-1/index.json`
- NAT gateway comparison: the same Cape Town Amazon EC2 offer, `NatGateway-Hours` at `$0.057`
- Route 53 hosted zone: `https://aws.amazon.com/route53/pricing/` at `$0.50` per hosted zone per month for the first 25 zones
- App Runner regions: `https://docs.aws.amazon.com/general/latest/gr/apprunner.html`
- Amplify regions: `https://docs.aws.amazon.com/general/latest/gr/amplify.html`
- Aurora Serverless v2 regions: `https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/Concepts.Aurora_Fea_Regions_DB-eng.Feature.ServerlessV2.html`
- SES Cape Town endpoint and email receiving endpoints: `https://docs.aws.amazon.com/general/latest/gr/ses.html`
- SES receiving regions: `https://docs.aws.amazon.com/ses/latest/dg/receiving-email.html`
- SES inbound price, `$0.10` per 1,000 messages and `$0.09` per 1,000 incoming 256 KB chunks: `https://aws.amazon.com/ses/pricing/`
- Google Workspace price: `https://workspace.google.com/pricing` and `https://knowledge.workspace.google.com/admin/billing/compare-flexible-and-annual-fixed-term-payment-plans`
- Cloudflare Email Routing: `https://www.cloudflare.com/products/email-routing/`
- ImprovMX price: `https://improvmx.com/pricing/`

A second always-on task adds about `$23.11`. RDS backup storage inside the allocated database size is included. S3 request charges are omitted because they are cents at this volume. SNS email is omitted because the launch alarm volume sits inside the free email allowance. The `$150` budget is the ceiling, not the forecast.

## What needs approval before apply

Sandile needs to approve each of these before any apply:

1. Enable `af-south-1` on account `564663679712` if it is not already enabled.
2. Create the state bucket with the bootstrap stack.
3. Replace `alarm_email` with a real inbox and confirm the SNS subscription after apply.
4. Confirm the GitHub repository that will hold the OIDC trust. The default is `sandile-phensulo/business-setup`.
5. Create the GitHub environment `production` with a required reviewer.
6. Put Paystack test keys into the Secrets Manager secret after the first apply. Do not put them in git.
7. Request SES production access. Until then SES only delivers to verified addresses.
8. Re-inventory current DNS for `propler.co.za`, then set `dns_enabled = true` only for the website and outbound mail records.
9. Accept or reject the Gmail forward under POPIA, verify `sandilephensulo@gmail.com` in SES while the account is in the sandbox, and list any existing receipt rule set in `af-south-1`.
10. Set `inbound_mx_enabled = true` only after that second DNS inventory and a separate approval. The planned MX value is `10 inbound-smtp.af-south-1.amazonaws.com`.
11. Review the first `terraform plan`. This change does not run apply.

## Bootstrap and apply steps

These steps are for Sandile after approval. They have not been run.

```bash
# 1. State bucket. Bootstrap keeps local state; store that state file securely.
cd infra/bootstrap
terraform init
terraform apply

# 2. Production stack, with no running task until the first image exists.
cd ../envs/prod
cp terraform.tfvars.example terraform.tfvars
# edit alarm_email and github_repository
terraform init
terraform plan
terraform apply

# 3. Build and push the first ARM image, using the ecr_repository_url output.
aws ecr get-login-password --region af-south-1 | docker login --username AWS --password-stdin <account>.dkr.ecr.af-south-1.amazonaws.com
docker build --platform linux/arm64 -t <ecr_repository_url>:bootstrap .
docker push <ecr_repository_url>:bootstrap

# 4. Run migrations once, then start one task. Prefer the deploy workflow after OIDC is trusted.
# 5. After the hosted zone exists and DNS has been inventoried, set dns_enabled = true and apply again.
```

GitHub repository variables after the first apply:

- `AWS_PLAN_ROLE_ARN`
- `AWS_APPLY_ROLE_ARN`
- `ECR_REPOSITORY_URL`

Pull requests run tests and `terraform plan`. A push to `main` builds the image, waits for approval on the `production` environment, applies Terraform, runs migrations, then updates the ECS service.
