import { randomUUID } from "node:crypto";
import { pricing, tierPrice, type SubscriptionTier } from "@/config/pricing";
import { latestPayment, listOrdersByCustomer, putOrder, putPayment } from "@/lib/data";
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
  await putOrder({
    id: orderId,
    customer_id: input.customerId,
    company_id: input.companyId,
    kind: input.kind,
    status: "awaiting_payment",
    amount_cents: input.amountCents,
    fee_lines: [],
    payload: input.payload,
    subscription_tier: input.tier ?? null,
    product_code: input.kind === "addon" ? "domain" : input.tier === "plus" ? "compliance-plus" : "compliance-base",
    sample: false,
  });
  await putPayment({
    id: randomUUID(),
    order_id: orderId,
    provider: provider.name,
    provider_reference: reference,
    status: "pending",
    amount_cents: input.amountCents,
    customer_email: input.email,
  });
  return orderId;
}

export function upgradeDifferenceCents(): number {
  return (tierPrice("plus") - tierPrice("base")) * 100;
}

export function addonAmountCents(domain: boolean, emailUsers: number): number {
  return (domain ? pricing.email.domainAnnualZar * 100 : 0) + emailUsers * pricing.email.perUserMonthlyZar * 100;
}

export async function latestAuthorization(customerId: string): Promise<{ code: string; email: string } | null> {
  const orders = await listOrdersByCustomer(customerId);
  for (const order of orders) {
    const payment = await latestPayment(String(order.id));
    if (payment?.status === "paid" && String(payment.authorization_code ?? "") !== "") {
      return { code: String(payment.authorization_code), email: String(payment.customer_email ?? "") };
    }
  }
  return null;
}
