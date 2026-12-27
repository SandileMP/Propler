# Propler (v1)

Private service for starting, running and growing a South African business: company registration, compliance tracking, and domain or email requests. Staff submit government filings manually. The app does not automate or scrape CIPC, SARS or CSD.

The brand name, domain, logo and colours live in `src/config/brand.ts`. The branch currently uses the name `Propler` and the host `propler.co.za`. SEO is still confirming the name with Sandile, and the domain is not purchased yet. `SITE_ORIGIN` overrides the canonical origin when the live host is known. Title tags, Organization JSON-LD, canonicals, the sitemap and `llms.txt` read those tokens.

`src/config/seo.ts` has `failBuildOnBrandPlaceholders` on. The legal entity is Propler (Pty) Ltd, Reg No 2017/182674/07, VAT No 4930308939. The confirmed address, phone, WhatsApp and support email are public and come from brand config. The support mailbox is not receiving mail yet.

## Architecture

- Next.js App Router, server-rendered public pages, minimal client JavaScript.
- PostgreSQL when `DATABASE_URL` is set; otherwise PGlite for local runs.
- Grok Bot sign-in via `cursor/identity.js`. No separate password login.
- Brand, prices, launch mode, navigation and the product catalogue live in `src/config/`.
- Marketing copy and SEO metadata live in `src/content/`.
- New services are added as catalogue entries with a flow, price, marketing path and queue kinds, rather than a separate checkout.

Public marketing URLs are the flat launch paths, including `/register-a-company`, `/compliance`, `/guides/csd-registration` and `/credit-score/good-credit-score`. The signed-in app follows the PRD (`/app/register/:id/:step`, `/admin`).

## Prices

Catalogue defaults, all read from `src/config/pricing.ts`:

- Registration R749, including the first beneficial ownership filing. An unnamed company is R699.
- Propler Base R890/year.
- Propler Plus R1,490/year. VAT registration is quoted separately.
- Domain R179/year. Email R179 per user per month.

Official CIPC fees of R125 and R175 are government fees, not catalogue prices.

`pricesProvisional` defaults to `true`. While it is true, displayed catalogue prices are labelled provisional. Offer schema stays off while launch mode is prelaunch, regardless of that flag. Set `pricesProvisional` to `false` only after the prices are confirmed, and keep Offer schema off until FIC registration and live checkout.

## Launch mode

`src/config/launch.ts` defaults to `prelaunch`. Public calls to action join the waitlist, and the public site does not take payments. Public checkout endpoints return 403. Signed-in testers can still open `/app/register/new` and pay with Paystack test checkout when the test keys are set. Keep public checkout closed until Sandile confirms the FIC/FICA position. Set `LAUNCH_MODE=live` only after that.

## Data model

| Table | Purpose |
| --- | --- |
| catalogue_products | Product catalogue synced from `src/config/catalogue.ts` |
| customers | Signed-in viewer, keyed by identity subject and stage |
| registration_applications | Wizard state and status |
| people, invitations, person_kyc | Directors, invite links, sample KYC |
| shareholdings, beneficial_owners | Ownership captured in the wizard |
| consents, mandates | Signer, version and content hash |
| orders, order_lines, payments, refunds | Price snapshot in cents, payment separate from filing status |
| companies, company_members, compliance_tasks, filing_records | Company record and manual filing queue |
| subscriptions | Tier `base` or `plus`, product code, entitlements, status, Paystack codes and seat quantity |
| paystack_plans, paystack_events | Synced plan codes and webhook event keys |
| domains, mailboxes | Add-on requests |
| documents | Uploaded files |
| public_holidays | Business-day deadline calendar |
| waitlist_entries, marketing_consents | Pre-launch leads and POPIA marketing consent |
| audit_events, order_events | Append-only history |

Registration statuses follow the PRD: `draft` → `awaiting_consents` → `awaiting_payment` → `kyc_review` → `ready_for_filing` → name states → `registration_submitted` → `registered` → `completed`, plus the exception statuses.

## Providers

Interfaces:

- `src/lib/payments/provider.ts` with Paystack in `src/lib/payments/paystack.ts` and the sample implementation in `src/lib/payments/sample.ts`
- `src/lib/kyc/provider.ts` with sample implementation in `src/lib/kyc/sample.ts`
- `src/lib/domains/provider.ts` with sample implementation in `src/lib/domains/sample.ts`
- `src/lib/documents/provider.ts` with Postgres sample storage in `src/lib/documents/database.ts` and S3 in `src/lib/documents/s3.ts`
- `src/lib/email/provider.ts` with a sample logger and SES in `src/lib/email/ses.ts`

Document bytes stay in Postgres unless `DOCUMENT_STORAGE=s3` or both `DOCUMENTS_BUCKET` and `DOCUMENTS_KMS_KEY_ID` are set. S3 uploads use the task role, SSE-KMS, and optional presigned PUTs at `/api/documents/uploads`. Production infrastructure is in `infra/README.md`. It has not been applied.

Paystack is used only when both `PAYSTACK_SECRET_KEY` and `PAYSTACK_PUBLIC_KEY` are test keys (`sk_test_` and `pk_test_`). If either key is absent, the sample provider stays in place and does not collect card details. `PAYMENT_PROVIDER=sample` forces the sample provider. KYC and domain adapters are still selected with `KYC_PROVIDER` or `DOMAIN_PROVIDER`. Payment adapters must verify the provider reference, amount and currency, and treat webhook event keys as unique. Identity adapters must not be described as Home Affairs checks unless that is true. Domain adapters must recheck availability after payment.

## Paystack test mode

Amounts come from `src/config/pricing.ts` and are sent to Paystack in ZAR cents:

- Registration R749 once-off, or R699 without a reserved name.
- Base R890/year and Plus R1,490/year, stored as Paystack plans `base` and `plus`.
- Domain R179/year and email R179 per user per month. Email subscriptions store the seat quantity.

A mixed first invoice is charged as one Paystack transaction, because a plan code would override the amount. After the server verifies that charge, it creates the matching subscriptions with a start date one period later so the first period is not charged twice. A subscription-only checkout initializes with the stored plan code.

The server initializes the transaction, then the tester can continue to Paystack hosted checkout or pay inline. The callback page is not proof of payment. Fulfillment requires a server-side verify of status, amount, currency and reference. The sample confirm button is refused while Paystack test keys are set.

Configure this webhook URL in the Paystack dashboard, on the test webhook setting:

`https://business-setup.apps.grok.bot/api/paystack/webhook`

The handler checks `x-paystack-signature` as HMAC SHA512 of the raw body keyed with `PAYSTACK_SECRET_KEY`, then verifies the transaction with Paystack. Event keys are unique, and a pending payment is marked paid only once, so retries and out-of-order events do not fulfil an order twice. Subscription create, renewal success, renewal failure and disable update billing, the compliance dashboard and the back office.

The published app is private, so Paystack cannot sign in to deliver webhooks until a reachable webhook path exists. A signed-in tester can still complete checkout, and the callback verifies that first payment. Opening billing also refreshes subscription status from Paystack.

Set the test secret and public keys on the app Secrets card. Do not put them in the repository.

Identity numbers are encrypted with AES-GCM. If `FIELD_ENCRYPTION_KEY` is unset on the published app, the server creates a key and stores it in the database. Local development uses a labelled non-production fallback. Use synthetic data only until the FIC and privacy launch gates are complete.

## CSD

The app never asks for a CSD password or OTP, and it does not automate the CSD portal. Base customers register on CSD themselves. Plus includes one assisted CSD registration. The customer still creates and controls the CSD account and enters login details on CSD.

## Local run

```bash
npm install
env -u DATABASE_URL npm run dev
```

The local viewer is the simulated team admin in `cursor/identity.dev.js`.

## Build

```bash
npm test
npm run build
```
