/**
 * Public information architecture. Marketing URLs stay on the SEO paths.
 * The registration label stays "Start a company" so the nav link text is descriptive.
 */
export const navigation = {
  primary: [
    { href: "/register-a-company", label: "Start a company", ariaLabel: "Start a company registration" },
    { href: "/after-registering-a-company", label: "After registration", ariaLabel: "After registering a company" },
    { href: "/compliance", label: "Compliance", ariaLabel: "Business compliance in South Africa" },
    { href: "/business-email", label: "Business email", ariaLabel: "Business email on your own domain" },
    { href: "/credit-score/good-credit-score", label: "Credit", ariaLabel: "Credit score guide" },
    { href: "/pricing", label: "Pricing", ariaLabel: "Pricing" },
  ],
  footer: [
    { href: "/register-a-company", label: "Start a company", ariaLabel: "Start a company registration" },
    { href: "/after-registering-a-company", label: "After registering a company" },
    { href: "/compliance", label: "Business compliance" },
    { href: "/business-email", label: "Business email" },
    { href: "/credit-score/good-credit-score", label: "Credit score guide" },
    { href: "/pricing", label: "Pricing" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
    { href: "/editorial-policy", label: "Editorial policy" },
    { href: "/affiliate-disclosure", label: "Affiliate disclosure" },
    { href: "/privacy", label: "Privacy" },
    { href: "/terms", label: "Terms" },
    { href: "/refunds", label: "Refunds" },
    { href: "/paia", label: "PAIA" },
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
