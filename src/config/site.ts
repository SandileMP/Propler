import { brand } from "./brand";

export const site = {
  locale: "en-ZA",
  /** CIPC name reservation accepts up to four proposed names. The pricing plan did not specify a different limit. */
  nameOptionLimit: 4,
  /** Nothing is filed with CIPC before payment. */
  filingStartsAfterPayment: true,
  sampleOtp: "246810",
  maxUploadBytes: 2 * 1024 * 1024,
  allowedUploadTypes: ["application/pdf", "image/jpeg", "image/png"],
} as const;

export const publicRoutes = [
  "/",
  "/register-a-company",
  "/how-to-register-a-company",
  "/cipc-annual-returns",
  "/compliance",
  "/after-registering-a-company",
  "/guides/csd-registration",
  "/guides/b-bbee-affidavit",
  "/beneficial-ownership",
  "/company-registration-cost",
  "/sars-company-registration",
  "/business-email",
  "/uif-coida-registration",
  "/vat-registration",
  "/co-za-domain",
  "/credit-score/good-credit-score",
  "/pricing",
  "/about",
  "/contact",
  "/help",
  "/privacy",
  "/terms",
  "/refunds",
  "/waitlist",
  "/affiliate-disclosure",
] as const;

export function pageTitle(title: string): string {
  return `${title} · ${brand.name}`;
}
