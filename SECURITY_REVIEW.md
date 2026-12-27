# Security review

This is an OWASP ASVS Level 2 style review of the Propler v1 application. It is not a certification. Public checkout stays closed until FIC registration is settled. Real personal data waits for the same gate. Nothing in AWS has been applied.

## Authentication and session

- Account pages use the hosting identity gate. The app does not keep its own password.
- Private and team admins can open the back office. Named operator emails can work the queue. Refunds and personal-data deletion stay admin-only.
- Local development uses a simulated viewer. A published app trusts only the signed identity header.

## CSRF

- State-changing routes call `csrfFailure`. Same-origin and `none` fetch metadata are allowed. Any other `Sec-Fetch-Site` value is refused. If that header is missing, a missing or null `Origin` is refused.
- The check does not compare `Origin` with `Host`, because the published host rewrites `Host`.

## Rate limiting

- Middleware limits non-GET API calls per forwarded IP.
- Waitlist, contact, consent and client-error routes have tighter limits.
- The limiter is in memory. It resets when the process restarts. A shared store is still needed before public launch.

## Input validation

- Text fields are trimmed and length-capped.
- Uploads accept PDF, JPEG and PNG under 2 MB.
- South African ID numbers are checksum-checked in the sandbox KYC provider.
- Paystack webhooks verify an HMAC SHA-512 of the raw body and ignore a repeated event key.

## CSP and security headers

- Responses set CSP, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` and `Permissions-Policy`.
- CSP allows Paystack inline checkout. Next.js still needs inline script and style allowances.
- Private routes send `X-Robots-Tag: noindex, nofollow`.

## IDOR

- Document download returns 404 unless the viewer owns the file or is staff, and only when the scan status is clean.
- Company, billing, privacy-request and task routes scope queries to the signed-in customer, except staff queues.
- Playwright checks that a foreign document id returns 404.

## Secrets

- Paystack keys, the field-encryption key and job secrets are read from the environment or Secrets Manager.
- No secret values are committed. `.env` files stay untracked.
- Client error capture and the Sentry adapter stay off unless explicitly enabled.

## Threat model

### Uploads

- A customer could upload malware or another customer's file id.
- Mitigations: type and size checks, customer-scoped object keys, SSE-KMS, a scan hook, and download blocked until the scan is clean.
- GuardDuty Malware Protection is planned and left off until the cost is accepted. Until then the stub scanner flags an EICAR marker.

### KYC

- A tester could submit a real ID before FIC registration.
- Mitigations: sandbox provider only, synthetic-data instructions, masked ID display, manual review, and no vendor signup.
- The sandbox result is not a Home Affairs or FICA verification.

### Payments

- A forged webhook or a repeated event could mark an order paid or change a subscription twice.
- Mitigations: signature check, amount and currency verification, event-key idempotency, and Paystack test keys only.
- Public checkout stays closed.

### Back office

- An operator must not automate CIPC, SARS or CSD, and must not collect CSD passwords or OTPs.
- Filing status changes are limited to the allowed transitions. The audit log is append-only.

## Findings fixed in this pass

- Invite KYC no longer treats a sandbox pass as a completed verification. It lands in submitted review.
- Document download now requires a clean scan.
- Waitlist and contact forms now have working JSON endpoints and a consent log.
- Privacy requests have a 30-day operator queue, export, and admin-only deletion.
- Audit rows record before and after values and reject updates.
- Reminder sends are unique per company, deadline and offset.

## Remaining decisions

- Accept or defer GuardDuty Malware Protection cost before enabling it.
- Replace the in-memory rate limiter before public traffic.
- Keep `hosted_zone_lookup` off until Route 53 finishes registering `propler.co.za`.
