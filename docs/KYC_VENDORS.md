# KYC vendor fit

The app talks to identity checks through `KycProvider` in `src/lib/kyc/provider.ts`. The only implementation today is the sandbox in `src/lib/kyc/sample.ts`. It checks the South African ID checksum, records a liveness placeholder, and sends anything uncertain to manual review.

No vendor account has been opened. A later adapter can implement the same interface for:

| Vendor | Fit |
| --- | --- |
| Smile ID | South African ID and selfie checks, with a webhook for the result. |
| VerifyNow | South African ID verification aimed at local onboarding flows. |
| Onfido | Document and selfie checks, with a manual-review path when the automatic result is unclear. |

Until FIC registration is settled, testers must use synthetic data only. The sandbox result is not a Home Affairs or FICA verification.
