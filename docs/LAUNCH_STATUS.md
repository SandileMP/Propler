# Launch status

Checked 27 December 2026 against commit `bc75289c9add1a3cfa2930f9e6927c10ed5b9e9f` on `cursor/sa-business-setup-e3b8`.

Propler is not ready for paid launch. Public checkout stays closed. Nothing in AWS has been applied. No CI run is recorded for this commit: Origin `checks_read` returned no runs. Local `npm test` on this commit passed 19/19.

## Explicit checks

| Check | Result | Evidence |
| --- | --- | --- |
| Paystack test mode | Partial | `src/lib/payments/paystack.ts` uses Paystack only when both keys are `sk_test_` and `pk_test_`. `tests/paystack.test.ts` passed signature, tamper, amount, idempotency and dunning cases. This VM has no Paystack keys, so local checkout uses the sample provider. Public checkout stays closed while `LAUNCH_MODE` is prelaunch. A live test-mode charge was not re-run in this check. |
| Beneficial ownership capture | Partial | The company step stores one shareholder and one beneficial-owner name in `src/app/api/register/step/route.ts`. `checkoutBlocker` in `src/lib/registration.ts` checks director KYC, director consent and the mandate. It does not check that beneficial-owner data exists. Payment creates an `initial_beneficial_ownership` task with `due_on = current_date + 10`, not 10 business days after the registration date. No CoR 14.3 upload step was found. No two-director end-to-end test exists. |
| Private publish | Private, contents not visible from this VM | `get-app-access` reports `business-setup` as private. `https://business-setup.apps.grok.bot/` returned the Grok Build sign-in page, so the live app contents could not be read here. The last publish submitted from this run was commit `56397a8`. Commit `bc75289` has not been republished. |
| Analytics | Missing | The cookie banner can record an analytics choice. `src/components/CookieConsent.tsx` sets `data-analytics` only when `NEXT_PUBLIC_ANALYTICS=1`. No analytics script, funnel events or Search Console connection is present. |
| DB backups | Planned, not verified | `infra/modules/database/main.tf` sets RDS `backup_retention_period = 7`. Nothing has been applied, and no backup restore has been tested. The published preview uses the host database, not that RDS instance. |
| PAIA manual | Missing | `src/app/paia/page.tsx` says the full PAIA manual is not published yet. Screenshot evidence for the current PAIA page is missing. |

## P0

| ID | Status | Evidence |
| --- | --- | --- |
| P0-01 | blocked on Sandile | The site names Propler (Pty) Ltd, registration number 2017/182674/07, in `src/config/brand.ts`. No written entity decision is stored in the repo. |
| P0-02 | blocked on Sandile | No FIC approval, goAML registration or RMCP is recorded. |
| P0-03 | partial | Registration wizard, director invites, consent, mandate and payment queue exist. See the beneficial ownership check above. Commit `bc75289`. No end-to-end registration test file. |
| P0-04 | partial | `KycProvider` is in `src/lib/kyc/provider.ts`. The sample provider checks the SA ID checksum and sends a pass to manual review. `tests/kyc.test.ts` passed. Production still accepts `KYC_PROVIDER=sample`; deployment does not fail when the mock is configured. |
| P0-05 | partial | Option C prices are in `src/config/pricing.ts`: R749, R890, R1,490, R179 and R179. Webhook tests in `tests/paystack.test.ts` passed. Public checkout endpoints call `publicCheckoutClosed()`. Live keys and FIC confirmation are still required before the flag can open. |
| P0-06 | partial | Billing shows invoices, card update, cancel at period end and dunning. `tests/paystack.test.ts` keeps a cancelled subscription cancelled after a late success event. `src/app/api/csd/route.ts` still records a Base customer's supplier number instead of refusing the request and offering an upgrade. |
| P0-07 | partial | Operators can claim a task, and a second claim returns 409. Audit rows reject updates in `tests/integration.test.ts`. Filing stays manual. `src/app/api/admin/task/route.ts` does not re-check payment, KYC or mandate before a filing status change. Document download in `src/app/api/documents/[id]/route.ts` does not write an audit row. |
| P0-08 | partial | The order page scopes the order to the signed-in customer. Playwright `e2e/flows.spec.ts` checks that a foreign document id returns 404. A full operator-to-customer status walkthrough was not re-run for this status file. Internal-note exposure was not covered by a test. |
| P0-09 | partial | Templates exist for order confirmation, document requests, deadline reminders and receipts. `src/lib/email/send.ts` logs a failed send and does not retry it. No test-inbox delivery was recorded. |
| P0-10 | partial | Terraform, security headers, structured logs and append-only audit exist. Staff MFA is not implemented. No secret values were found in the tracked tree during the earlier gitleaks scan. AWS has not been applied. Backup restore is untested. |
| P0-11 | partial | Consent events store purpose, time and version `2026-12`. Marketing checkboxes are unticked by default. Privacy requests have a 30-day queue. Retention deletion currently covers waitlist and contact rows only. FICA hold and full expiry deletion are not implemented. `tests/integration.test.ts` covers the 30-day due date and admin-only deletion. |
| P0-12 | blocked on Sandile | Information Officer in config is Sandile Phensulo. Registration with the Information Regulator, operator agreements and the breach runbook are not recorded. |
| P0-13 | partial | `/privacy`, `/terms`, `/refunds` and `/paia` load from the footer. Terms, privacy and refunds are marked draft. The PAIA manual is unpublished. Public pages currently omit address, phone and email. No ECTA section 43 page was found. VAT wording is still unconfirmed in `src/config/pricing.ts`. |
| P0-14 | blocked on Sandile | No named filing operator, CIPC customer code or delegated SARS access is recorded. |
| P0-15 | blocked on Sandile | `docs/KYC_VENDORS.md` lists Smile ID, VerifyNow and Onfido. No vendor has been contracted. |
| P0-16 | blocked on Sandile | Paystack business verification and live keys are not recorded. |
| P0-17 | partial | Local lint, typecheck, unit tests, static build and placeholder proof passed earlier on this branch. `SECURITY_REVIEW.md` is written. No CI run link exists for `bc75289`. Open items include staff MFA, production rejection of the mock KYC adapter, and the in-memory rate limiter. |
| P0-18 | blocked on Sandile | Address and phone are stored in `src/config/brand.ts` and are currently left off public pages. Support email stays unpublished. Written approval of terms, refunds and VAT wording is not in the repo. |
| P0-19 | partial | `src/lib/compliance/calendar.ts` derives annual-return, beneficial-ownership, B-BBEE and tax reminders. `tests/calendar.test.ts` and the idempotent reminder test passed. Public holidays are seeded for 2026 and 2027. A reported ownership change does not yet create a beneficial-ownership task due in 10 business days. |

## P1

| ID | Status | Evidence |
| --- | --- | --- |
| P1-01 | not started | Read-only DNS lookup on 27 December 2026: `propler.co.za` A `198.18.128.27`, `www.propler.co.za` A `198.18.128.28`. No MX, TXT, NS, SOA or DMARC answers were returned. No DNS switch has been made. |
| P1-02 | stubbed | Domain search is a placeholder. Operators update domain and mailbox status by hand. The add-on is not connected to a registrar. |
| P1-03 | not started | Cookie consent exists. Funnel analytics do not. |
| P1-04 | partial | The 15 launch pages, sitemap, robots.txt and placeholder check are in the static export. Search Console is not connected. `propler.co.za` is not serving this site. |
| P1-05 | partial | The credit page is educational and says no paid affiliate links are published. A recorded National Credit Act review is missing. |
| P1-06 | blocked on Sandile | No trademark or CIPC class check is recorded. |
| P1-07 | blocked on Sandile | The support mailbox is not live. Homepage copy in `bc75289` is still a draft pending Sandile. |

## P2

| ID | Status | Evidence |
| --- | --- | --- |
| P2-01 | not started | No registrar or mailbox API is wired. |
| P2-02 | not started | Reminder preferences default WhatsApp reminders to off. No WhatsApp or SMS send path exists. |
| P2-03 | not started | No CIPC API client exists. |
| P2-04 | not started | No conversion, handling-time or renewal report exists. |

## Launch checklist

Every checklist item remains unconfirmed for launch. The items above are the current evidence. Paid launch stays no-go while FIC, live Paystack keys, the PAIA manual, approved legal terms and Sandile's AWS approval are outstanding.
