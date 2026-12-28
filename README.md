# Propler (v1)

Private service for starting, running and growing a South African business: company registration, compliance tracking, and domain or email requests. Staff submit government filings manually. The app does not automate or scrape CIPC, SARS or CSD.

The brand name, domain, logo and colours live in `src/config/brand.ts`. The branch currently uses the name `Propler` and the host `propler.co.za`. SEO is still confirming the name with Sandile, and the domain is not purchased yet. `SITE_ORIGIN` overrides the canonical origin when the live host is known. Title tags, Organization JSON-LD, canonicals, the sitemap and `llms.txt` read those tokens.

`src/config/seo.ts` has `failBuildOnBrandPlaceholders` on. The legal entity is Propler (Pty) Ltd, Reg No 2017/182674/07, VAT No 4930308939. The confirmed address, phone, WhatsApp and support email are public and come from brand config. The support mailbox is not receiving mail yet.

## Architecture

- Next.js App Router, server-rendered public pages, minimal client JavaScript.
- Production runtime is OpenNext on Lambda `arm64` behind CloudFront. See `DEPLOY.md`.
- Application data lives in one DynamoDB table. Local runs and tests use an in-memory store when `DYNAMODB_TABLE` is unset.
- Customers sign in with an email magic link. Back office access is limited to `ADMIN_EMAILS`.
- Brand, prices, launch mode, navigation and the product catalogue live in `src/config/`.
- Marketing copy and SEO metadata live in `content/seo/`.
- New services are added as catalogue entries with a flow, price, marketing path and queue kinds, rather than a separate checkout.

Public marketing URLs are the flat launch paths, including `/register-a-company`, `/compliance`, `/guides/csd-registration` and `/credit-score/good-credit-score`. The signed-in app follows the PRD (`/app/register/:id/:step`, `/admin`).

## Prices

Catalogue defaults, all read from `src/config/pricing.ts`:

- Registration R749, including the first beneficial ownership filing. An unnamed company is R699.
- Propler Base R890/year.
- Propler Plus R1,490/year. VAT registration is quoted separately.
- Domain R179/year. Email R179 per user per month.

Official CIPC fees of R125 and R175 are government fees, not catalogue prices.

`pricesProvisional` defaults to `true`. While it is true, displayed catalogue prices are labelled launch pricing. Offer schema stays off while checkout is closed. Set `pricesProvisional` to `false` only after the prices are confirmed.

## Launch mode

Public checkout stays closed unless `CHECKOUT_ENABLED=true`. While it is closed, public calls to action join the waitlist and public checkout endpoints return 403. `LAUNCH_MODE=live` is a local override for the same switch. When checkout is enabled, the homepage and header calls to action start registration, and payment uses Paystack.

## Data model

One DynamoDB table holds customers, orders, companies, KYC submissions, subscriptions, compliance deadlines, the operator queue, the audit log, and Paystack event keys. Keys, GSIs, and access patterns are in `DEPLOY.md`. Sessions, magic links, and contact codes use the `ttl` attribute. Public holidays used by the compliance calendar live in code.

Registration statuses follow the PRD: `draft` → `awaiting_consents` → `awaiting_payment` → `kyc_review` → `ready_for_filing` → name states → `registration_submitted` → `registered` → `completed`, plus the exception statuses.

## Providers

Interfaces:

- `src/lib/payments/provider.ts` with Paystack in `src/lib/payments/paystack.ts` and the sample implementation in `src/lib/payments/sample.ts`
- `src/lib/kyc/provider.ts` with sample implementation in `src/lib/kyc/sample.ts`
- `src/lib/domains/provider.ts` with sample implementation in `src/lib/domains/sample.ts`
- `src/lib/documents/provider.ts` with local item storage in `src/lib/documents/database.ts` and S3 in `src/lib/documents/s3.ts`
- `src/lib/email/provider.ts` with a sample logger and SES in `src/lib/email/ses.ts`
- `src/lib/kyc/manual.ts` for launch KYC. The sample adapter stays available only when checkout is closed.

Production document bytes go to S3 with SSE-KMS and presigned PUTs at `/api/documents/uploads`. Production mail goes through SES. Do not apply the older ECS and RDS tree under `infra/`. The production resource list is in `DEPLOY.md`.

Paystack is used when both `PAYSTACK_SECRET_KEY` and `PAYSTACK_PUBLIC_KEY` are a matching test pair or a matching live pair. If checkout is closed and the keys are absent, the sample provider stays in place and does not collect card details. Checkout enabled without keys fails closed. KYC is manual when `KYC_PROVIDER=manual` or checkout is enabled. Domain requests stay on the sample adapter and the operator queue. Payment adapters must verify the provider reference, amount and currency, and treat webhook event keys as unique. Identity checks must not be described as Home Affairs checks. Domain adapters must recheck availability after payment.

## Paystack

Amounts come from `src/config/pricing.ts` and are sent to Paystack in ZAR cents:

- Registration R749 once-off, or R699 without a reserved name.
- Base R890/year and Plus R1,490/year, stored as Paystack plans `base` and `plus`.
- Domain R179/year and email R179 per user per month. Email subscriptions store the seat quantity.

A mixed first invoice is charged as one Paystack transaction, because a plan code would override the amount. After the server verifies that charge, it creates the matching subscriptions with a start date one period later so the first period is not charged twice. A subscription-only checkout initializes with the stored plan code.

The server initializes the transaction, then the tester can continue to Paystack hosted checkout or pay inline. The callback page is not proof of payment. Fulfillment requires a server-side verify of status, amount, currency and reference. The sample confirm button is refused while Paystack test keys are set.

Configure this webhook URL in the Paystack dashboard:

`https://propler.co.za/api/paystack/webhook`

The handler checks `x-paystack-signature` as HMAC SHA512 of the raw body keyed with `PAYSTACK_SECRET_KEY`, then verifies the transaction with Paystack. Event keys are unique, and a pending payment is marked paid only once, so retries and out-of-order events do not fulfil an order twice. Subscription create, renewal success, renewal failure and disable update billing, the compliance dashboard and the back office.

The callback page is not proof of payment. Opening billing also refreshes subscription status from Paystack.

Load Paystack keys from Secrets Manager at runtime. Do not put them in the repository.

Identity numbers are encrypted with AES-GCM. Production requires `FIELD_ENCRYPTION_KEY`. Local development can generate a key and store it in the data store. Production builds seed nothing.

## CSD

The app never asks for a CSD password or OTP, and it does not automate the CSD portal. Base customers register on CSD themselves. Plus includes one assisted CSD registration. The customer still creates and controls the CSD account and enters login details on CSD.

## Local run

```bash
npm install
DYNAMODB_MEMORY=1 DEV_FAKE_VIEWER=1 npm run dev
```

Local runs use the in-memory store. Set `DEV_FAKE_VIEWER=1` to use the simulated team admin in `cursor/identity.dev.js` until a magic-link session is set. That viewer is ignored when `NODE_ENV=production`. Set `CHECKOUT_ENABLED=true` to open checkout locally. Production requires `DYNAMODB_TABLE` and does not seed data.

## Build

```bash
npm test
npm run typecheck
npm run build:open-next
```

Create the application table once with `DYNAMODB_TABLE=propler-prod AWS_REGION=af-south-1 npm run migrate`. The command does not insert rows.
