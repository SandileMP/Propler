/**
 * Public information architecture. Marketing URLs stay on the SEO paths.
 * Add a hub here when a new public section is published.
 */
export const navigation = {
  primary: [
    { href: "/register-a-company", label: "Start a company", ariaLabel: "Start a company registration" },
    { href: "/compliance", label: "Run and stay compliant", ariaLabel: "Run and stay compliant" },
    { href: "/guides/csd-registration", label: "Grow", ariaLabel: "Grow: tender preparation guides" },
    { href: "/#existing", label: "Already registered?", ariaLabel: "Already registered a company?" },
  ],
  footer: [
    { href: "/register-a-company", label: "Start a company", ariaLabel: "Start a company registration" },
    { href: "/compliance", label: "Run and stay compliant", ariaLabel: "Run and stay compliant" },
    { href: "/guides/csd-registration", label: "Grow", ariaLabel: "Grow: tender preparation guides" },
    { href: "/business-email", label: "Business email" },
    { href: "/credit-score/good-credit-score", label: "Credit score guide" },
    { href: "/pricing", label: "Pricing" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
    { href: "/editorial-policy", label: "Editorial policy" },
    { href: "/privacy", label: "Privacy" },
    { href: "/terms", label: "Terms" },
    { href: "/refunds", label: "Refunds" },
    { href: "/paia", label: "PAIA" },
    { href: "/how-to-register-a-company", label: "How to register a company" },
    { href: "/company-registration-cost", label: "Company registration cost" },
    { href: "/after-registering-a-company", label: "After registering a company" },
    { href: "/cipc-annual-returns", label: "CIPC annual returns" },
    { href: "/beneficial-ownership", label: "Beneficial ownership" },
    { href: "/guides/b-bbee-affidavit", label: "B-BBEE affidavit" },
    { href: "/sars-company-registration", label: "SARS company registration" },
    { href: "/vat-registration", label: "VAT registration" },
    { href: "/uif-coida-registration", label: "UIF and COIDA" },
    { href: "/co-za-domain", label: ".co.za domain" },
  ],
} as const;
