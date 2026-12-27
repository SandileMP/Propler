# Propler (v1)

Private service for starting, running and growing a South African business: company registration, compliance tracking, and domain or email requests. Staff submit government filings manually. The app does not automate or scrape CIPC, SARS or CSD.

The brand name, domain, logo and colours live in `src/config/brand.ts`. The branch currently uses the name `Propler` and the host `propler.co.za`. SEO is still confirming the name with Sandile, and the domain is not purchased yet. `SITE_ORIGIN` overrides the canonical origin when the live host is known. Title tags, Organization JSON-LD, canonicals, the sitemap and `llms.txt` read those tokens.

`src/config/seo.ts` has `failBuildOnBrandPlaceholders`. It is off for now. Turn it on only after the final name and domain are confirmed. Legal entity, address, support email and WhatsApp stay placeholders.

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

`src/config/launch.ts` defaults to `prelaunch`. Public calls to action join the waitlist, and the public site does not take payments. Signed-in testers can still open `/app/register/new`. Keep checkout closed until FIC registration and the payment provider are ready. Set `LAUNCH_MODE=live` only after that.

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
| subscriptions | Tier `base` or `plus`, product code, entitlements and status |
| domains, mailboxes | Add-on requests |
| documents | Uploaded files |
| public_holidays | Business-day deadline calendar |
| waitlist_entries, marketing_consents | Pre-launch leads and POPIA marketing consent |
| audit_events, order_events | Append-only history |

Registration statuses follow the PRD: `draft` → `awaiting_consents` → `awaiting_payment` → `kyc_review` → `ready_for_filing` → name states → `registration_submitted` → `registered` → `completed`, plus the exception statuses.

## Providers

Interfaces:

- `src/lib/payments/provider.ts` with sample implementation in `src/lib/payments/sample.ts`
- `src/lib/kyc/provider.ts` with sample implementation in `src/lib/kyc/sample.ts`
- `src/lib/domains/provider.ts` with sample implementation in `src/lib/domains/sample.ts`

To swap a provider, add an adapter and select it with `PAYMENT_PROVIDER`, `KYC_PROVIDER` or `DOMAIN_PROVIDER`. Payment adapters must verify the provider reference, amount and currency, and treat webhook event keys as unique. Identity adapters must not be described as Home Affairs checks unless that is true. Domain adapters must recheck availability after payment.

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
npm run build
```
