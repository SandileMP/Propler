import { brand } from "@/config/brand";
import { checkoutEnabled } from "@/config/launch";
import { absoluteUrl } from "@/config/origin";
import { pricing, shownZar } from "@/config/pricing";

export function GET() {
  const status = checkoutEnabled()
    ? ""
    : `\nStatus: Coming soon. ${brand.name} is not taking orders yet; visitors can join the waitlist.\n`;
  const body = `# ${brand.name}

> ${brand.name} (${absoluteUrl("/")}) is an independent private South African business setup platform for company registration, ongoing compliance, .co.za domains and business email. It is not affiliated with CIPC, BizPortal, SARS or National Treasury.
${status}
## Services
- [Register a company](${absoluteUrl("/register-a-company")}): ${shownZar(pricing.registration.totalZar)} for a named private company, including CIPC fees and the initial beneficial ownership filing. Unnamed company: ${shownZar(pricing.registration.unnamedTotalZar)}.
- [Pricing](${absoluteUrl("/pricing")}): Registration ${shownZar(pricing.registration.totalZar)}, ${pricing.tiers.base.name} ${shownZar(pricing.tiers.base.annualZar, "/year")}, ${pricing.tiers.plus.name} ${shownZar(pricing.tiers.plus.annualZar, "/year")}.
- [Business compliance](${absoluteUrl("/compliance")}): ${pricing.tiers.base.name}, ${shownZar(pricing.tiers.base.annualZar, "/year")}, covers the annual return, beneficial ownership updates, reminders and one B-BBEE affidavit. ${pricing.tiers.plus.name}, ${shownZar(pricing.tiers.plus.annualZar, "/year")}, adds CSD and SARS tax registrations.
- [Business email](${absoluteUrl("/business-email")}): .co.za domain ${shownZar(pricing.email.domainAnnualZar, "/year")}, plus business email ${shownZar(pricing.email.perUserMonthlyZar, " per user/month")}.

## Guides
- [How to register a company with CIPC](${absoluteUrl("/how-to-register-a-company")})
- [Company registration costs](${absoluteUrl("/company-registration-cost")})
- [What to do after registering a company](${absoluteUrl("/after-registering-a-company")})
- [CSD registration](${absoluteUrl("/guides/csd-registration")})
- [B-BBEE certificates and affidavits](${absoluteUrl("/guides/b-bbee-affidavit")})
- [CIPC annual returns](${absoluteUrl("/cipc-annual-returns")})
- [Beneficial ownership](${absoluteUrl("/beneficial-ownership")})
- [SARS income tax for new companies](${absoluteUrl("/sars-company-registration")})
- [VAT registration](${absoluteUrl("/vat-registration")})
- [UIF and COIDA for employers](${absoluteUrl("/uif-coida-registration")})
- [.co.za domains](${absoluteUrl("/co-za-domain")})
- [Understanding credit scores](${absoluteUrl("/credit-score/good-credit-score")})

## About
- [About](${absoluteUrl("/about")})
- [Editorial policy](${absoluteUrl("/editorial-policy")})
- [Affiliate disclosure](${absoluteUrl("/affiliate-disclosure")})
- [Contact](${absoluteUrl("/contact")})
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
