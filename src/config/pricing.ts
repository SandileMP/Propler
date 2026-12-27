import { rand } from "@/lib/format";
import { brand } from "./brand";

/**
 * Single server-side price catalogue.
 * Change figures here. Pages, checkout, copy and JSON-LD all read this file.
 * Checkout stays closed while launch mode is prelaunch.
 */

export type FeeLine = {
  id: string;
  label: string;
  amountZar: number;
  kind: "government" | "service" | "addon";
  placeholder?: string;
};

export type SubscriptionTier = "base" | "plus";

export const pricing = {
  currency: "ZAR",
  /**
   * When true, displayed prices are labelled provisional and JSON-LD omits
   * price and Offer values. Sandile has not finalised the option C figures.
   */
  pricesProvisional: true,
  /** PLACEHOLDER: Sandile must confirm VAT treatment before launch. */
  vat: {
    confirmed: false,
    treatment: "[PLACEHOLDER: VAT treatment unconfirmed. Confirm with an accountant how VAT applies to these prices and to CIPC disbursements.]",
  },
  registration: {
    code: "registration",
    name: "Company registration",
    totalZar: 749,
    cipcNamedZar: 175,
    cipcUnnamedZar: 125,
    /** Unnamed company deducts R50, matching the CIPC fee difference. */
    unnamedDeductionZar: 50,
    feeSplitConfirmed: false,
    feeSplitNote:
      "[PLACEHOLDER: fee split unconfirmed. Named total uses the CIPC named fee. An unnamed company deducts R50. Sandile must confirm the split and VAT treatment.]",
    unnamedTotalZar: 699,
    serviceFeeNamedZar: 574,
    serviceFeeUnnamedZar: 574,
    includesInitialBo: true,
  },
  tiers: {
    base: {
      code: "base" as const,
      name: `${brand.name} Base`,
      annualZar: 890,
      entitlements: ["annual_return", "beneficial_ownership", "reminders", "bee"] as const,
      summary: "Annual return, beneficial ownership updates, deadline reminders, and one B-BBEE affidavit or eligible free CIPC certificate per year.",
    },
    plus: {
      code: "plus" as const,
      name: `${brand.name} Plus`,
      annualZar: 1490,
      entitlements: ["annual_return", "beneficial_ownership", "reminders", "bee", "csd", "sars"] as const,
      summary: "Everything in Base, plus assisted CSD registration and SARS tax registrations. VAT registration is quoted separately.",
    },
  },
  email: {
    domainAnnualZar: 179,
    perUserMonthlyZar: 179,
    priceConfirmed: true,
  },
} as const;

export function tierPrice(tier: SubscriptionTier): number {
  return pricing.tiers[tier].annualZar;
}

export function tierHas(tier: SubscriptionTier | null | undefined, entitlement: string): boolean {
  if (!tier) return false;
  return (pricing.tiers[tier].entitlements as readonly string[]).includes(entitlement);
}

export function shownZar(amountZar: number, period = ""): string {
  const value = `R${amountZar.toLocaleString("en-ZA")}${period}`;
  return pricing.pricesProvisional ? `${value} provisional` : value;
}

/** Official CIPC fees are not catalogue prices and are never labelled provisional. */
export function officialZar(amountZar: number, period = ""): string {
  return `${rand(amountZar)}${period}`;
}

export function provisionalNote(): string | null {
  if (!pricing.pricesProvisional) return null;
  return "Prices shown are provisional and indicative. They are not a final offer.";
}

export function emailPriceLabel(): string {
  return `domain ${shownZar(pricing.email.domainAnnualZar, "/year")}, plus email ${shownZar(pricing.email.perUserMonthlyZar, " per user per month")}`;
}

export function registrationFees(withName: boolean): {
  lines: FeeLine[];
  totalZar: number;
} {
  const cipc = withName ? pricing.registration.cipcNamedZar : pricing.registration.cipcUnnamedZar;
  const service = withName
    ? pricing.registration.serviceFeeNamedZar
    : pricing.registration.serviceFeeUnnamedZar;
  const total = withName ? pricing.registration.totalZar : pricing.registration.unnamedTotalZar;
  return {
    totalZar: total,
    lines: [
      {
        id: "cipc",
        label: withName ? "CIPC fee (company with a name)" : "CIPC fee (company without a name)",
        amountZar: cipc,
        kind: "government",
      },
      {
        id: "service",
        label: `${brand.name} service fee`,
        amountZar: service,
        kind: "service",
        placeholder: pricing.registration.feeSplitNote,
      },
    ],
  };
}

export function checkoutTotal(input: {
  withName: boolean;
  tier: SubscriptionTier | null;
  emailUsers: number;
  domain: boolean;
}): { lines: FeeLine[]; totalZar: number } {
  const base = registrationFees(input.withName);
  const lines = [...base.lines];
  if (input.tier) {
    const tier = pricing.tiers[input.tier];
    lines.push({
      id: tier.code,
      label: `${tier.name} (1 year)`,
      amountZar: tier.annualZar,
      kind: "addon",
    });
  }
  if (input.domain) {
    lines.push({
      id: "domain",
      label: ".co.za domain (1 year)",
      amountZar: pricing.email.domainAnnualZar,
      kind: "addon",
    });
  }
  if (input.emailUsers > 0) {
    lines.push({
      id: "email",
      label: `Business email (${input.emailUsers} user${input.emailUsers === 1 ? "" : "s"}, first month)`,
      amountZar: pricing.email.perUserMonthlyZar * input.emailUsers,
      kind: "addon",
    });
  }
  return {
    lines,
    totalZar: lines.reduce((sum, line) => sum + line.amountZar, 0),
  };
}
