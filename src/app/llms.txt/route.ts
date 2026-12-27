import { brand } from "@/config/brand";
import { absoluteUrl } from "@/config/origin";
import { emailPriceLabel, officialZar, pricing, shownZar } from "@/config/pricing";

export function GET() {
  const body = `# ${brand.name}

> ${brand.name} helps South African founders start, run and grow a business. It is a private service and is not affiliated with CIPC, BizPortal, SARS or National Treasury. The prep is automated and our team submits the filings. Public checkout is closed until launch. Canonical host: ${brand.domain}.

## Services
- [Register a company](${absoluteUrl("/register-a-company")}): Registration ${shownZar(pricing.registration.totalZar)}, including the ${officialZar(pricing.registration.cipcNamedZar)} CIPC fee for a named company and the first beneficial ownership filing.
- [Pricing](${absoluteUrl("/pricing")}): Registration ${shownZar(pricing.registration.totalZar)}. ${pricing.tiers.base.name} ${shownZar(pricing.tiers.base.annualZar, "/year")}. ${pricing.tiers.plus.name} ${shownZar(pricing.tiers.plus.annualZar, "/year")}. ${emailPriceLabel()}.
- [Compliance](${absoluteUrl("/compliance")}): ${pricing.tiers.base.name} ${shownZar(pricing.tiers.base.annualZar, "/year")}. ${pricing.tiers.plus.name} ${shownZar(pricing.tiers.plus.annualZar, "/year")}.
- [Business email](${absoluteUrl("/business-email")}): ${emailPriceLabel()}.

## Guides
- [How to register a company](${absoluteUrl("/how-to-register-a-company")})
- [Company registration cost](${absoluteUrl("/company-registration-cost")})
- [What to do after registering a company](${absoluteUrl("/after-registering-a-company")})
- [CSD registration](${absoluteUrl("/guides/csd-registration")})
- [B-BBEE affidavit](${absoluteUrl("/guides/b-bbee-affidavit")})
- [CIPC annual returns](${absoluteUrl("/cipc-annual-returns")})
- [Beneficial ownership](${absoluteUrl("/beneficial-ownership")})
- [SARS company registration](${absoluteUrl("/sars-company-registration")})
- [VAT registration](${absoluteUrl("/vat-registration")})
- [UIF and COIDA registration](${absoluteUrl("/uif-coida-registration")})
- [.co.za domain](${absoluteUrl("/co-za-domain")})
- [What is a good credit score](${absoluteUrl("/credit-score/good-credit-score")})

## About
- [About](${absoluteUrl("/about")})
- [Editorial policy](${absoluteUrl("/editorial-policy")})
- [Contact](${absoluteUrl("/contact")})
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
