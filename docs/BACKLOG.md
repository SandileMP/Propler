# Backlog

Items below were queued during the public waitlist launch and are not part of that static build. Checkout stays off. No AWS changes were applied.

## SEO brand-swap remainder (WB-4)

- Re-enable `failBuildOnBrandPlaceholders` and scan generated public output in CI.
- Add Propler Consulting as a JSON-LD `brand` and Probility as a `subOrganization`, if Sandile still wants those entities on the public graph.
- Keep the placeholder-injection proof: a dirty build must fail and a clean build must pass.
- Search Console and CloudFront invalidation wait until the domain is live.

## Full v1 PRD scope

Queued production work after the public waitlist site: KYC provider interface, S3 document storage, SES email, compliance calendar, operator back office, domain and email add-on, Base and Plus subscriptions, POPIA request handling, tests, monitoring and a security review.

Domain note from that request: read the Route 53 hosted zone as a data source. Do not create or buy the zone. Apply nothing without Sandile's approval.

## Paystack

Paystack test-mode checkout, verified webhooks and subscription lifecycle stay behind the closed public checkout. Live keys and FIC registration are still required before payments open.

## AWS plan

Cape Town Terraform for account 564663679712 is in `infra/` and has not been applied. A later plan may cover the unapplied stack. Do not apply without approval.

Inbound mail for `support@propler.co.za` was also queued: SES receiving, encrypted short-retention storage, forwarding, and an MX record, after a read-only DNS inventory. SES receiving may be unavailable in af-south-1. That work is not part of the static launch.

## PRD launch status

A later run asked for `docs/LAUNCH_STATUS.md` covering the PRD P0, P1 and P2 items, then P0 delivery in PRD order. That status document and the remaining P0 work were not started for this waitlist launch.

## CSD guide

`/guides/csd-registration` is published for the waitlist launch. The CSD claim is verified. Final go-live SEO copy is still queued and will replace the current markdown when it arrives.
