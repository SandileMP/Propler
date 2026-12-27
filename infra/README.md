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
| VPC, ALB, ECS, RDS, S3 documents, SES, Secrets Manager, KMS, CloudWatch, SNS, ECR, ACM for the load balancer | `af-south-1` | POPIA residency for app, database and documents. These services are available in Cape Town. |
| ACM certificate | `af-south-1` | The certificate is attached to the regional load balancer. CloudFront is not used, so no `us-east-1` certificate is required. If CloudFront is added later, that certificate must be requested in `us-east-1`. CloudFront is a global edge network, so it is left out of the launch path to keep request handling in Cape Town. |
| Route 53 | Global | DNS is a global service. The hosted zone is read, not created. Query data is not the application database. |
| IAM, STS, GitHub OIDC | Global | Identity is not regional. |
| AWS Budgets | Global | The Budgets API is not a Cape Town resource. It stores budget configuration and spend totals, not customer documents. |
| Terraform state bucket | `af-south-1` | State can contain resource metadata. It stays in Cape Town. |

`af-south-1` is an opt-in region. It must be enabled on the account before apply.

Until `dns_enabled` is true, the load balancer listens on HTTP only and the certificate stays pending. That is deliberate: the domain zone is looked up only after it exists, and current MX, SPF, DKIM and DMARC records must be inventoried before this stack writes DNS.

## DNS

`propler.co.za` was reported registered in the AWS account through Route 53, and that registration may still be processing. `hosted_zone_lookup` defaults to false until the public hosted zone exists. When lookup or `dns_enabled` is true, the stack reads the zone by `domain_name`, unless `hosted_zone_id` is set. It never calls RegisterDomain and never creates a hosted zone.

DNS writes, once enabled:

- ACM validation records
- alias records for the apex and `www`
- SES DKIM CNAMEs
- MAIL FROM MX and SPF on `mail.propler.co.za`
- DMARC `p=none` on `_dmarc.propler.co.za`

Apex SPF is not overwritten, so an existing mail provider on the domain is left in place. DMARC starts at `p=none` until that mail path is confirmed. Do not set `dns_enabled = true` until those existing records have been read.

## Launch cost estimate

Assumptions: 730 hours, one Fargate task at 0.5 vCPU and 1 GB, one load balancer averaging 1 LCU, three public IPv4 addresses, `db.t4g.micro` with 20 GB gp3, 5 GB of documents, 1 GB of ECR images, four secrets, one customer-managed KMS key, nine alarms, 1 GB of log ingest, 500 emails, 10 GB of internet egress, and the existing hosted zone. No free-tier credit is applied. Prices are on-demand USD from the public AWS Price List for `af-south-1`, published between 10 and 24 December 2026, plus the Route 53 hosted-zone price.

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
| **Estimated total** | **85.14** |

Sources:

- Fargate, RDS, load balancer, VPC, S3, Secrets Manager, KMS, SES, CloudWatch, ECR and data transfer: `https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/<offer>/current/af-south-1/index.json`
- NAT gateway comparison: the same Cape Town Amazon EC2 offer, `NatGateway-Hours` at `$0.057`
- Route 53 hosted zone: `https://aws.amazon.com/route53/pricing/` at `$0.50` per hosted zone per month for the first 25 zones
- App Runner regions: `https://docs.aws.amazon.com/general/latest/gr/apprunner.html`
- Amplify regions: `https://docs.aws.amazon.com/general/latest/gr/amplify.html`
- Aurora Serverless v2 regions: `https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/Concepts.Aurora_Fea_Regions_DB-eng.Feature.ServerlessV2.html`
- SES Cape Town endpoint: `https://docs.aws.amazon.com/general/latest/gr/ses.html`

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
8. Inventory current DNS for `propler.co.za`, then set `dns_enabled = true`.
9. Review the first `terraform plan`. This change does not run apply.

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
