/**
 * Public information architecture. Marketing URLs stay on the SEO paths.
 * The registration label stays "Start a company" so the nav link text is descriptive.
 */
export const navigation = {
  primary: [
    { href: "/#start", label: "Start", ariaLabel: "Start your business" },
    { href: "/#run", label: "Run and stay compliant", ariaLabel: "Run your business and stay compliant" },
    { href: "/#grow", label: "Grow", ariaLabel: "Grow your business" },
    { href: "/#existing", label: "Already registered?", ariaLabel: "Already registered your company" },
  ],
  footer: [
    { href: "/register-a-company", label: "Start a company", ariaLabel: "Start a company registration" },
    { href: "/after-registering-a-company", label: "After registering a company" },
    { href: "/compliance", label: "Business compliance" },
    { href: "/business-email", label: "Business email" },
    { href: "/credit-score/good-credit-score", label: "Credit score guide" },
    { href: "/pricing", label: "Pricing" },
    { href: "/waitlist", label: "Waitlist" },
    { href: "/contact", label: "Contact" },
    { href: "/privacy", label: "Privacy notice" },
    { href: "/terms", label: "Terms and conditions" },
    { href: "/refunds", label: "Refund and cancellation policy" },
    { href: "/paia", label: "PAIA" },
    { href: "/ecta", label: "ECTA disclosures" },
    { href: "/how-to-register-a-company", label: "How to register a company" },
    { href: "/company-registration-cost", label: "Company registration cost" },
    { href: "/cipc-annual-returns", label: "CIPC annual returns" },
    { href: "/beneficial-ownership", label: "Beneficial ownership" },
    { href: "/guides/csd-registration", label: "CSD registration" },
    { href: "/guides/b-bbee-affidavit", label: "B-BBEE affidavit" },
    { href: "/sars-company-registration", label: "SARS company registration" },
    { href: "/vat-registration", label: "VAT registration" },
    { href: "/uif-coida-registration", label: "UIF and COIDA" },
    { href: "/co-za-domain", label: ".co.za domain" },
  ],
} as const;
