import { randomUUID } from "node:crypto";
import { pricing, tierPrice, type SubscriptionTier } from "@/config/pricing";
import { sql, sqlOne } from "@/lib/db";
import { getPaymentProvider } from "./index";

export async function createPendingOrder(input: {
  customerId: string;
  companyId: string;
  email: string;
  kind: "subscription" | "upgrade" | "addon";
  amountCents: number;
  payload: Record<string, unknown>;
  tier?: SubscriptionTier | null;
}): Promise<string> {
  const orderId = randomUUID();
  const provider = getPaymentProvider();
  const reference = provider.name === "paystack"
    ? `ord${orderId.replace(/-/g, "")}`
    : `SAMPLE-${orderId.replace(/-/g, "").slice(0, 12).toUpperCase()}`;
  await sql(
    `insert into orders (id, customer_id, company_id, kind, status, amount_cents, fee_lines, payload, subscription_tier, product_code)
     values ($1,$2,$3,$4,'awaiting_payment',$5,'[]'::jsonb,$6::jsonb,$7,$8)`,
    [
      orderId,
      input.customerId,
      input.companyId,
      input.kind,
      input.amountCents,
      JSON.stringify(input.payload),
      input.tier ?? null,
      input.kind === "addon" ? "domain" : input.tier === "plus" ? "compliance-plus" : "compliance-base",
    ],
  );
  await sql(
    `insert into payments (id, order_id, provider, provider_reference, status, amount_cents, customer_email)
     values ($1,$2,$3,$4,'pending',$5,$6)`,
    [randomUUID(), orderId, provider.name, reference, input.amountCents, input.email],
  );
  return orderId;
}

export function upgradeDifferenceCents(): number {
  return (tierPrice("plus") - tierPrice("base")) * 100;
}

export function addonAmountCents(domain: boolean, emailUsers: number): number {
  return (domain ? pricing.email.domainAnnualZar * 100 : 0) + emailUsers * pricing.email.perUserMonthlyZar * 100;
}

export async function latestAuthorization(customerId: string): Promise<{ code: string; email: string } | null> {
  return sqlOne<{ code: string; email: string }>(
    `select p.authorization_code as code, p.customer_email as email
     from payments p join orders o on o.id = p.order_id
     where o.customer_id = $1 and p.status = 'paid' and p.authorization_code <> ''
     order by p.updated_at desc limit 1`,
    [customerId],
  );
}
