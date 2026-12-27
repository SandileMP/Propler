/**
 * Offer rules that are decided. Prices live in pricing.ts.
 * Every registration includes the first beneficial ownership filing.
 */
export const offer = {
  registrationIncludesInitialBo: true,
  boCopy:
    "Every registration includes the first beneficial ownership filing for a company owned directly by individuals. The filing is due within 10 business days of incorporation.",
} as const;
