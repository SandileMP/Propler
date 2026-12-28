# Propler production deploy

Account `564663679712`, region `af-south-1`, site `https://propler.co.za`.

This handover is the OpenNext bundle and the resource list. Do not apply the older ECS, RDS, or container Terraform under `infra/`. That tree still describes the previous container plan. Do not change DNS from this document. Keep the existing email DNS records.

## Runtime

- Next.js 15.5.31 App Router, React 19.3.1, Node 22
- OpenNext `@opennextjs/aws` 3.10.4, Lambda `arm64`, response streaming
- CloudFront in front of the server function, image function, and static assets
- DynamoDB on-demand for application data, with point-in-time recovery
- S3 for customer documents, SSE-KMS, private bucket, presigned uploads
- SES in `af-south-1` for magic links, contact codes, and transactional mail
- Secrets Manager for keys, loaded at runtime from `APP_SECRETS_ARN`
- EventBridge Scheduler for the daily reminder job
- No RDS, no Postgres, no containers

Build locally with `npm run build:open-next`. The archive `/opt/cursor/artifacts/propler-app-deploy.tar.gz` is the `.open-next` output.

OpenNext 3.10.4 treats Next 15 as outside the two-year support window after 2026-10-21. The build script calls the OpenNext builder with that override because the CLI flag parser in 3.10.4 does not enable it.

## Bundle layout

From `.open-next/open-next.output.json`:

| Piece | Path | Runtime |
| --- | --- | --- |
| Server | `.open-next/server-functions/default` | Lambda arm64, handler `index.handler`, streaming, API Gateway HTTP API v2 converter |
| Images | `.open-next/image-optimization-function` | Lambda arm64, handler `index.handler` |
| Static assets | `.open-next/assets` | Upload to the asset bucket under `_assets` |
| Cache seed | `.open-next/cache` | Upload under `_cache` |
| Tag-cache init | `.open-next/dynamodb-provider` | One-off Lambda after the cache table exists |
| Revalidation | `.open-next/revalidation-function` | Lambda triggered by SQS |
| Warmer | `.open-next/warmer-function` | Optional scheduled Lambda |

CloudFront behaviours, in order:

1. `_next/image*` → image function
2. `_next/data/*` → server function
3. `BUILD_ID`, `_next/*`, `robots.txt`, `logo.svg`, `icon.svg`, `og.png`, `apple-touch-icon.png`, `fonts/*`, `grid.svg` → asset bucket
4. `*` → server function

Use an ACM certificate in `us-east-1` for CloudFront. Point the distribution at `propler.co.za` only when you choose to switch DNS. This handover does not change DNS.

Suggested Lambda settings: server 1024 MB or more, timeout 30 seconds, architecture `arm64`, runtime `nodejs22.x`. Enable a function URL with auth type `NONE`, or an HTTP API with payload format 2.0. The Function URL stays public so Paystack webhook bodies can reach the server through CloudFront. The server wrapper is `aws-lambda-streaming`.

On the CloudFront origin for the server function, add a custom origin header:

- Name: `x-origin-verify`
- Value: the same secret as `ORIGIN_VERIFY_SECRET` on the server Lambda

When `ORIGIN_VERIFY_SECRET` is set, middleware returns 403 unless that header matches. The check covers every matched route, including `/api/*` and `/api/paystack/webhook`. Middleware reads only the header and does not consume the request body, so response streaming is unchanged. Leave `ORIGIN_VERIFY_SECRET` unset for local runs. Call the site, the Paystack webhook, and the reminder job through CloudFront so the header is added. A direct Function URL request without the header is rejected.

## AWS resources

Create these in `af-south-1` unless noted.

1. **Application table** `propler-prod`
   - Billing: on-demand (`PAY_PER_REQUEST`)
   - Keys: `pk` (string, hash), `sk` (string, range)
   - GSIs, all projection `ALL`:
     - `gsi1`: `gsi1pk`, `gsi1sk`
     - `gsi2`: `gsi2pk`, `gsi2sk`
     - `gsi3`: `gsi3pk`, `gsi3sk`
   - Point-in-time recovery: on
   - TTL attribute: `ttl`
   - No seed data

2. **OpenNext cache table** `propler-prod-open-next-cache`
   - On-demand
   - Keys: `tag` (string, hash), `path` (string, range)
   - After deploy, invoke `.open-next/dynamodb-provider` once so it writes `dynamodb-cache.json`

3. **OpenNext cache bucket** `propler-prod-open-next-cache`
   - Private, block public access
   - Holds ISR objects written by the server function

4. **Asset bucket** `propler-prod-assets`
   - Private
   - CloudFront origin access control
   - Upload `.open-next/assets` to `_assets` and `.open-next/cache` to `_cache`

5. **Document bucket** already planned as private SSE-KMS
   - Keep public access blocked
   - CORS must allow `PUT` from `https://propler.co.za` and `https://www.propler.co.za`
   - Server writes with `aws:kms` and the documents key

6. **Documents KMS key**
   - Server role needs `kms:Encrypt`, `kms:Decrypt`, `kms:GenerateDataKey`

7. **SES**
   - Verify the sending domain or address in `af-south-1`
   - Keep the current mail DNS records
   - Production access must be granted before customer mail leaves the sandbox

8. **Secrets Manager secret** `propler-prod/app`
   - JSON keys listed below
   - Do not put secret values in Lambda environment variables if they can live in this secret

9. **SQS revalidation queue** `propler-prod-revalidation`
   - Server function sends
   - Revalidation function consumes

10. **EventBridge Scheduler**
    - Daily schedule, Africa/Johannesburg
    - Target: a small Lambda, or an API destination, that `POST`s `https://propler.co.za/api/internal/reminders`
    - Header `x-reminder-secret` must match `REMINDER_JOB_SECRET`
    - The job refreshes compliance dates and sends due reminders
    - Reminder sends are idempotent through conditional writes

11. **Optional scan callback**
    - `POST /api/internal/scan-result` with header `x-scan-secret`
    - Use only if GuardDuty Malware Protection for S3 is enabled

SQS is required for OpenNext revalidation. Application jobs do not need a second queue at launch.

## Migration command

From a checkout of this repo, with credentials that can create and update the application table:

```bash
DYNAMODB_TABLE=propler-prod AWS_REGION=af-south-1 npm run migrate
```

`scripts/migrate.mjs` creates the table if it is missing, enables point-in-time recovery, and enables TTL on `ttl`. It does not insert rows.

Create the OpenNext cache table separately. The application migrate command does not create it.

## Environment variables

Set these on the server function. Values already present in the environment win over the secret.

| Name | Required | Purpose |
| --- | --- | --- |
| `NODE_ENV` | yes | `production` |
| `AWS_REGION` | yes | `af-south-1` |
| `DYNAMODB_TABLE` | yes | Application table name |
| `SITE_ORIGIN` | yes | `https://propler.co.za` |
| `CHECKOUT_ENABLED` | yes for launch | `true` opens checkout and swaps waitlist CTAs |
| `APP_SECRETS_ARN` | yes | Secrets Manager secret ARN |
| `ADMIN_EMAILS` | yes | `sandilephensulo@gmail.com` |
| `FIELD_ENCRYPTION_KEY` | yes | Encrypts director ID numbers |
| `PAYSTACK_SECRET_KEY` | yes | Live secret key |
| `PAYSTACK_PUBLIC_KEY` | yes | Live public key |
| `SES_FROM_ADDRESS` | yes | Verified From address |
| `DOCUMENTS_BUCKET` | yes | Document bucket |
| `DOCUMENTS_KMS_KEY_ID` | yes | Documents KMS key |
| `REMINDER_JOB_SECRET` | yes | Reminder route secret |
| `CACHE_BUCKET_NAME` | yes | OpenNext cache bucket |
| `CACHE_BUCKET_REGION` | yes | `af-south-1` |
| `CACHE_DYNAMO_TABLE` | yes | OpenNext tag-cache table |
| `REVALIDATION_QUEUE_URL` | yes | Revalidation queue URL |
| `REVALIDATION_QUEUE_REGION` | yes | `af-south-1` |
| `ORIGIN_VERIFY_SECRET` | yes | Shared secret CloudFront sends as `x-origin-verify` |
| `OPEN_NEXT_BUILD_ID` | no | Defaults from the build |

Optional:

| Name | Purpose |
| --- | --- |
| `OPERATOR_EMAILS` | Extra back-office operators |
| `SES_CONFIGURATION_SET` | SES configuration set |
| `SCAN_JOB_SECRET` | Malware scan callback |
| `GOOGLE_ADS_TAG_ID` | `AW-859485231`. The tag loads only when this is set |
| `GOOGLE_ADS_LABEL_PAYMENT` | `RdVlCIrc5tYdEK_o6pkD`. Label only; `send_to` is tag id, a slash, then this label |
| `GOOGLE_ADS_LABEL_REG_START` | `2CQjCI3c5tYdEK_o6pkD`. Label only |
| `GOOGLE_ADS_LABEL_SIGNUP` | `MkVHCJDc5tYdEK_o6pkD`. Waitlist or guide sign-up label |
| `KYC_PROVIDER` | `manual` is already selected in production |
| `DOCUMENT_STORAGE` | `s3` |
| `EMAIL_PROVIDER` | SES is selected when `SES_FROM_ADDRESS` is set |
| `MALWARE_SCAN` | `stub` until GuardDuty is wired |
| `DOMAIN_PROVIDER` | Leave `sample`. Domain and mailbox requests stay in the operator queue |
| `OTEL_ENABLED` | `1` to emit one start span |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Collector URL |
| `OTEL_SERVICE_NAME` | Defaults to `propler` |

Secret JSON keys loaded from `APP_SECRETS_ARN`:

- `PAYSTACK_SECRET_KEY`
- `PAYSTACK_PUBLIC_KEY`
- `FIELD_ENCRYPTION_KEY`
- `ADMIN_EMAILS`
- `SES_FROM_ADDRESS`
- `DOCUMENTS_BUCKET`
- `DOCUMENTS_KMS_KEY_ID`
- `REMINDER_JOB_SECRET`
- `SCAN_JOB_SECRET`
- `GOOGLE_ADS_TAG_ID`
- `GOOGLE_ADS_LABEL_PAYMENT`
- `GOOGLE_ADS_LABEL_REG_START`
- `GOOGLE_ADS_LABEL_SIGNUP`

Do not set `DATABASE_URL`. The app does not use Postgres.

## IAM for the server function

Allow:

- `dynamodb:GetItem`, `PutItem`, `DeleteItem`, `Query` on the application table and its indexes
- `dynamodb:GetItem`, `PutItem`, `Query`, `BatchWriteItem` on the OpenNext cache table
- `s3:GetObject`, `PutObject`, `DeleteObject` on the OpenNext cache bucket
- `s3:GetObject`, `PutObject`, `HeadObject` on the document bucket
- `kms:Encrypt`, `kms:Decrypt`, `kms:GenerateDataKey` on the documents key
- `ses:SendEmail` and `ses:SendRawEmail` for the verified identity
- `secretsmanager:GetSecretValue` on the app secret
- `sqs:SendMessage` on the revalidation queue
- CloudWatch Logs write

The image function needs read access to the cache or asset bucket used as its loader.

The reminder caller needs permission to invoke its own Lambda, or to call the HTTPS destination. It does not need DynamoDB access.

## Paystack

Webhook URL: `https://propler.co.za/api/paystack/webhook`

The route checks HMAC SHA512 of the raw body against `x-paystack-signature`.

Enable these events:

- `charge.success`
- `subscription.create`
- `subscription.disable`
- `subscription.not_renew`
- `invoice.payment_failed`
- `invoice.update`
- `refund.processed`
- `charge.dispute.create`
- `charge.dispute.resolve`

Each event key is claimed with a conditional put on `PAYEVENT#…`. A repeated delivery returns 200 and does not apply the event again. If processing fails, the claim is deleted so Paystack can retry.

Checkout uses live keys when `CHECKOUT_ENABLED=true`. Amount and currency are verified with Paystack before an order is marked paid.

Launch prices, labelled launch pricing while `pricesProvisional` is true:

- Registration R749 named, R699 unnamed
- Service fee R574
- Base R890/year
- Plus R1,490/year
- Domain R179/year
- Email R179 per user/month

## Application table design

Single table. Every item has `pk` and `sk`. List screens use a GSI. Sessions, magic links, contact codes, and pending signup attribution carry `ttl`.

Waitlist rows, guide marketing-consent rows, customer profiles, registration drafts and paid registration orders store first-touch attribution when a sign-up includes it: `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, `ref`, `referrer`, `landing_path`, `captured_at`, optional `heard_about` / `heard_about_other`, and Google click fields `gclid`, `gbraid`, `wbraid`, `click_at` and `consent_state`. The back office shows those fields on the waitlist and customer lists. A first-party cookie `propler_attr` keeps the first landing for 30 days.

The Google Ads tag stays off while `GOOGLE_ADS_TAG_ID` is unset. No Google script loads in that state. Production reads the tag id and labels from the app secret. Each conversion `send_to` is `GOOGLE_ADS_TAG_ID` + `/` + the label. When the tag id is set, Consent Mode defaults deny `ad_storage`, `ad_user_data`, `ad_personalization` and `analytics_storage` until the visitor chooses. A waitlist sign-up fires the sign-up conversion only after the server saves the row and only when advertising measurement is allowed. Add `?gtag_debug=1` to log which conversion events would fire, without making a payment. A verified registration payment writes an `OFFLINECONV#reference` row. `/admin/conversions` lists those rows and `/api/admin/conversions` downloads pending live rows as CSV. This build does not upload conversions to Google Ads.

### Keys and GSIs

| Entity | pk | sk | gsi1 | gsi2 | gsi3 |
| --- | --- | --- | --- | --- | --- |
| Customer | `CUSTOMER#id` | `PROFILE` | `OWNER#sub#stage` / `CUSTOMER` | `EMAIL#email` / `CUSTOMER#id` | `LIST#CUSTOMERS` / `created#id` |
| Order | `ORDER#id` | `META` | `CUSTOMER#customerId` / `ORDER#created#id` | `STATUS#status` / `created#id` | `LIST#ORDERS` / `created#id` |
| Payment | `PAYMENT#id` | `META` | `ORDER#orderId` / `PAYMENT#created#id` | `PAYREF#reference` / `PAYMENT` | `LIST#PAYMENTS` / `created#id` |
| Company | `COMPANY#id` | `META` | `CUSTOMER#customerId` / `COMPANY#created#id` | | `LIST#COMPANIES` / `created#id` |
| Application | `APP#id` | `META` | `CUSTOMER#customerId` / `APP#updated#id` | | |
| Person | `PERSON#id` | `META` | `CUSTOMER#customerId` / `PERSON#id` | | |
| Application person | `APP#applicationId` | `PERSON#role#personId` | | | |
| KYC submission | `PERSON#personId` | `KYC` | | | `LIST#KYC` / `created#personId` |
| Invitation | `INVITE#id` | `META` | | `INVITE#tokenHash` / `INVITE` | |
| Draft | `DRAFT#customerId` | `META` | | | |
| Draft pointer | `DRAFTID#id` | `META` | | | |
| Subscription | `SUB#id` | `META` | `CUSTOMER#customerId` / `SUB#created#id` | `COMPANY#companyId` / `SUB#created#id` | `LIST#SUBS` / `created#id` |
| Paystack subscription lookup | `PAYSUB#code` | `META` | | | |
| Operator task | `TASK#id` | `META` | `COMPANY#companyId` / `TASK#due#id` | `TASKSTATUS#status` / `due#id` | `LIST#TASKS` / `due#id` |
| Document | `DOC#id` | `META` | `CUSTOMER#customerId` / `DOC#created#id` | `ORDER#orderId` / `DOC#id` | |
| Domain | `DOMAIN#id` | `META` | `COMPANY#companyId` / `DOMAIN#created#id` | `CUSTOMER#customerId` / `DOMAIN#created#id` | `LIST#DOMAINS` / `updated#id` |
| Mailbox | `DOMAIN#domainId` | `MAILBOX#id` | | | |
| Paystack event | `PAYEVENT#key` | `META` | | | |
| Plan | `PLAN#code` | `META` | | | |
| Paystack subscription state | `PAYSTATE#code` | `META` | | `PAYEMAIL#email` / `updated` | |
| Audit log | `AUDIT` | `created#id` | `ORDER#orderId` / `AUDIT#created#id` | | |
| Order event | `ORDER#orderId` | `EVENT#created#id` | | | |
| Reminder send | `REMINDER#companyId` | `kind#dueOn#offset` | | | |
| Magic link | `MAGIC#tokenHash` | `META` | | | |
| Session | `SESSION#tokenHash` | `META` | | | |
| Contact code | `CONTACT#customerId` | `CODE` | | | |
| Pending signup attribution | `PENDINGATTR#email` | `META` | | | |
| Waitlist | `WAITLIST#id` | `META` | | | `LIST#WAITLIST` / `created#id` |
| Conversion claim | `CONV#kind#transactionId` | `META` | | | |
| Offline conversion | `OFFLINECONV#reference` | `META` | | `OFFLINESTATUS#status` / `created#id` | `LIST#OFFLINECONV` / `created#id` |
| Contact message | `CONTACTMSG#id` | `META` | | | `LIST#CONTACT` / `created#id` |
| Consent | `CUSTOMER#customerId` | `CONSENT#created#id` | | | |
| Privacy request | `PRIVACY#id` | `META` | `CUSTOMER#customerId` / `PRIVACY#created#id` | | `LIST#PRIVACY` / `due#id` |
| Notification | `CUSTOMER#customerId` | `NOTICE#created#id` | | | |
| Compliance deadline | `COMPANY#companyId` | `ITEM#kind` | `COMPANY#companyId` / `ITEM#due#id` | | |
| Filing | `TASK#taskId` | `FILING#created#id` | | | |
| Share / beneficial owner / mandate | `APP#applicationId` | `SHARE#…`, `BO#…`, `MANDATE#v1` | | | |
| Runtime key | `KEY#name` | `META` | | | |

### Access patterns

- Customer by id: get `CUSTOMER#id` / `PROFILE`
- Customer by signed-in owner: query `gsi1` `OWNER#sub#stage`
- Customer by email: query `gsi2` `EMAIL#email`
- Customer list for the back office: query `gsi3` `LIST#CUSTOMERS`
- Orders for a customer: query `gsi1` `CUSTOMER#id`, prefix `ORDER#`
- Order queue: query `gsi3` `LIST#ORDERS`
- Latest payment for an order: query `gsi1` `ORDER#id`, prefix `PAYMENT#`, newest first
- Payment by Paystack reference: query `gsi2` `PAYREF#reference`
- Mark a payment paid once: put with condition `status = pending`
- Companies for a customer: query `gsi1` `CUSTOMER#id`, prefix `COMPANY#`
- Company list and reminder scan: query `gsi3` `LIST#COMPANIES`
- KYC queue: query `gsi3` `LIST#KYC`
- KYC for one person: get `PERSON#id` / `KYC`
- Invitation by token hash: query `gsi2` `INVITE#hash`
- Subscriptions for a customer or company: `gsi1` or `gsi2`
- Subscription by Paystack code: get `PAYSUB#code`, then get the subscription
- Operator tasks: query `gsi3` `LIST#TASKS`, ordered by due date
- Documents for a customer: query `gsi1` `CUSTOMER#id`, prefix `DOC#`
- Domain and mailbox queue: query `gsi3` `LIST#DOMAINS`
- Paystack idempotency: conditional put `PAYEVENT#key` if `pk` does not exist
- Audit log: query `AUDIT`, newest first
- Audit for one order: query `gsi1` `ORDER#id`, prefix `AUDIT#`
- Claim a reminder send: conditional put `REMINDER#companyId` / `kind#due#offset`
- Magic link and session: get by token hash; reject when `ttl` is past; DynamoDB TTL deletes the item later
- Consume a magic link once: put with condition `attribute_not_exists(consumed_at)`
- Waitlist, privacy, and contact retention: query the matching `LIST#` GSI

Public holidays used by the compliance calendar live in code, not in the table.

## Auth, KYC, and filing

- Customers sign in with an email magic link. The link lasts 20 minutes. The session cookie lasts 14 days.
- Back office access on AWS comes only from that magic-link session when the signed-in email is in `ADMIN_EMAILS`. `OPERATOR_EMAILS` can work the queue. Refunds and personal-data deletion stay admin-only.
- Do not set `DEV_FAKE_VIEWER`, `CURSOR_APP_ID`, or `VERCEL` on the server Lambda. Production treats a request with no session as anonymous. `x-cursor-identity` is ignored unless `CURSOR_APP_ID` is set. The local fake viewer runs only when `NODE_ENV` is not `production` and `DEV_FAKE_VIEWER=1`. `VERCEL` does not change auth.
- Launch KYC is manual. The customer uploads an ID copy, a selfie, and proof of address. A format check can fail the submission. A pass stays in review until an operator approves it.
- Filing stays blocked until payment is verified and every director KYC row is approved.
- The app does not ask for a CSD password or OTP, and it does not automate CIPC, SARS, or CSD portals.
- Production builds seed nothing.

## Smoke-test checklist

Run these after the stack is up. Do not switch DNS until you choose to.

1. `GET /api/health` returns `{ "ok": true }`.
2. `https://propler.co.za/` still serves the marketing homepage, sitemap, robots.txt, and llms.txt.
3. With `CHECKOUT_ENABLED` unset or `false`, the homepage CTA is still the waitlist.
4. With `CHECKOUT_ENABLED=true`, the homepage and header CTA go to `/app/register/new`.
5. `/login` sends a magic link through SES. The callback sets `propler_session` and opens `/app`.
6. A second use of the same magic link is rejected.
7. `sandilephensulo@gmail.com` can open `/admin`. Any other customer email cannot.
7a. With no session cookie, `/admin` shows the sign-in page and `POST /api/admin/kyc` returns 403. A forged `x-cursor-identity` header does not open either.
8. Start a registration, upload ID, selfie, and proof of address, and confirm `/admin/kyc` shows the three document links.
9. Pay with the live Paystack checkout. The webhook marks the payment paid once.
10. Replay the same webhook and confirm the order does not fulfil twice.
11. Confirm filing stays blocked until the operator approves KYC.
12. Upload a document and confirm the object lands in the private bucket under SSE-KMS.
13. Invoke the reminder job twice for the same deadline and confirm the second run skips the send.
14. Confirm no sample companies, sample payments, or seed rows exist.
15. Confirm the Paystack dashboard webhook URL is `https://propler.co.za/api/paystack/webhook`.
16. A direct request to the server Function URL without `x-origin-verify` returns 403. The same path through CloudFront succeeds, including `POST /api/paystack/webhook`.

## What this handover does not do

- It does not run Terraform or any AWS apply.
- It does not change DNS.
- It does not publish secret values.
- It does not turn on checkout by itself. Set `CHECKOUT_ENABLED=true` when you are ready to take orders.
