import { brand } from "./brand";
import { pricing } from "./pricing";

/**
 * Product and service catalogue. Add a service here, then give it a flow.
 * Prices stay provisional until Sandile confirms them. Checkout stays closed
 * while launch mode is prelaunch.
 */
export type Billing = "once" | "year" | "month";
export type ProductFlow = "registration" | "subscribe" | "domain" | "email" | "request";

export type CatalogueProduct = {
  code: string;
  name: string;
  summary: string;
  billing: Billing;
  priceZar: number;
  available: boolean;
  flow: ProductFlow;
  marketingPath: string;
  entitlements: readonly string[];
  queueKinds: readonly string[];
  tier?: "base" | "plus";
};

export const catalogue = {
  products: [
    {
      code: "registration",
      name: "Company registration",
      summary: "Standard private company registration, including the first beneficial ownership filing.",
      billing: "once",
      priceZar: pricing.registration.totalZar,
      available: true,
      flow: "registration",
      marketingPath: "/register-a-company",
      entitlements: [],
      queueKinds: ["name_reservation", "incorporation", "initial_beneficial_ownership", "sars_income_tax_number"],
    },
    {
      code: "compliance-base",
      name: `${brand.name} Base`,
      summary: "Annual return, beneficial ownership updates, deadline reminders, and one B-BBEE affidavit or eligible free CIPC certificate per year.",
      billing: "year",
      priceZar: pricing.tiers.base.annualZar,
      available: true,
      flow: "subscribe",
      marketingPath: "/compliance",
      entitlements: ["annual_return", "beneficial_ownership", "reminders", "bee"],
      queueKinds: ["annual_return", "beneficial_ownership", "bee"],
      tier: "base",
    },
    {
      code: "compliance-plus",
      name: `${brand.name} Plus`,
      summary: "Everything in Base, plus assisted CSD registration and SARS tax registrations. VAT registration is quoted separately.",
      billing: "year",
      priceZar: pricing.tiers.plus.annualZar,
      available: true,
      flow: "subscribe",
      marketingPath: "/compliance",
      entitlements: ["annual_return", "beneficial_ownership", "reminders", "bee", "csd", "sars"],
      queueKinds: ["annual_return", "beneficial_ownership", "bee", "csd", "sars"],
      tier: "plus",
    },
    {
      code: "domain",
      name: ".co.za domain",
      summary: "A .co.za domain registered in the customer's name.",
      billing: "year",
      priceZar: pricing.email.domainAnnualZar,
      available: true,
      flow: "domain",
      marketingPath: "/co-za-domain",
      entitlements: [],
      queueKinds: ["domain"],
    },
    {
      code: "email",
      name: "Business email",
      summary: "Business email on the customer's own domain.",
      billing: "month",
      priceZar: pricing.email.perUserMonthlyZar,
      available: true,
      flow: "email",
      marketingPath: "/business-email",
      entitlements: [],
      queueKinds: ["email"],
    },
  ] as const satisfies readonly CatalogueProduct[],
  tasks: {
    name_reservation: "Name reservation",
    incorporation: "Company incorporation",
    initial_beneficial_ownership: "Initial beneficial ownership",
    sars_income_tax_number: "SARS income tax number",
    annual_return: "Annual return",
    beneficial_ownership: "Beneficial ownership",
    bee: "B-BBEE document",
    csd: "CSD registration",
    sars: "SARS registration",
    domain: "Domain setup",
    email: "Mailbox setup",
  } as Record<string, string>,
} as const;

export function productByCode(code: string): CatalogueProduct | undefined {
  return catalogue.products.find((product) => product.code === code);
}

export function productForTier(tier: "base" | "plus"): CatalogueProduct {
  const product = catalogue.products.find((item) => "tier" in item && item.tier === tier);
  if (!product) throw new Error(`No catalogue product for tier ${tier}`);
  return product;
}

export function productForTask(kind: string): CatalogueProduct | undefined {
  return catalogue.products.find((product) => (product.queueKinds as readonly string[]).includes(kind));
}

export function taskLabel(kind: string): string {
  return catalogue.tasks[kind] ?? kind.replaceAll("_", " ");
}

export function availableProducts(): CatalogueProduct[] {
  return catalogue.products.filter((product) => product.available);
}
