import { sql, sqlOne } from "@/lib/db";
import { getPaymentProvider, paystackConfigured } from "./index";
import { paystackCallbackUrl } from "./origin";
import { planCode, syncPaystackPlans } from "./paystack";

export async function ensurePaystackCheckout(orderId: string, customerId: string): Promise<{
  authorizationUrl: string;
  accessCode: string;
  reference: string;
} | null> {
  if (!paystackConfigured()) return null;
  const order = await sqlOne<{ id: string; customer_id: string; amount_cents: number; kind: string; status: string; subscription_tier: string | null; payload: unknown }>(
    "select id, customer_id, amount_cents, kind, status, subscription_tier, payload from orders where id = $1",
    [orderId],
  );
  if (!order || order.customer_id !== customerId || order.status !== "awaiting_payment") return null;
  const payment = await sqlOne<{
    id: string;
    provider_reference: string;
    authorization_url: string;
    access_code: string;
    customer_email: string;
    checkout_mode: string;
  }>(
    "select id, provider_reference, authorization_url, access_code, customer_email, checkout_mode from payments where order_id = $1 order by created_at desc limit 1",
    [orderId],
  );
  if (!payment) return null;
  if (payment.authorization_url && payment.access_code) {
    return { authorizationUrl: payment.authorization_url, accessCode: payment.access_code, reference: payment.provider_reference };
  }
  await syncPaystackPlans();
  const payload = typeof order.payload === "string" ? JSON.parse(order.payload) as Record<string, unknown> : (order.payload ?? {}) as Record<string, unknown>;
  const tier = order.subscription_tier === "plus" || payload.tier === "plus" ? "plus" : order.subscription_tier === "base" || payload.tier === "base" ? "base" : null;
  const usePlan = order.kind === "subscription" && tier !== null;
  const storedPlan = usePlan && tier ? await planCode(tier) : null;
  const session = await getPaymentProvider().createCheckout({
    orderId,
    amountCents: order.amount_cents,
    currency: "ZAR",
    returnPath: `/start/pay/${orderId}/callback`,
    email: payment.customer_email,
    callbackUrl: paystackCallbackUrl(orderId),
    reference: payment.provider_reference,
    planCode: storedPlan ?? undefined,
    metadata: { order_id: orderId, kind: order.kind },
  });
  await sql(
    `update payments set authorization_url = $2, access_code = $3, checkout_mode = $4, updated_at = now() where id = $1`,
    [payment.id, session.authorizationUrl ?? "", session.accessCode ?? "", usePlan ? "plan" : "once"],
  );
  return {
    authorizationUrl: session.authorizationUrl ?? "",
    accessCode: session.accessCode ?? "",
    reference: session.reference,
  };
}
