import { getOrder, latestPayment, putPayment } from "@/lib/data";
import { getPaymentProvider, paystackConfigured } from "./index";
import { paystackCallbackUrl } from "./origin";
import { planCode, syncPaystackPlans } from "./paystack";

export async function ensurePaystackCheckout(orderId: string, customerId: string): Promise<{
  authorizationUrl: string;
  accessCode: string;
  reference: string;
} | null> {
  if (!paystackConfigured()) return null;
  const order = await getOrder(orderId);
  if (!order || order.customer_id !== customerId || order.status !== "awaiting_payment") return null;
  const payment = await latestPayment(orderId);
  if (!payment) return null;
  if (payment.authorization_url && payment.access_code) {
    return {
      authorizationUrl: String(payment.authorization_url),
      accessCode: String(payment.access_code),
      reference: String(payment.provider_reference),
    };
  }
  await syncPaystackPlans();
  const payload = typeof order.payload === "string" ? JSON.parse(order.payload) as Record<string, unknown> : (order.payload ?? {}) as Record<string, unknown>;
  const tier = order.subscription_tier === "plus" || payload.tier === "plus" ? "plus" : order.subscription_tier === "base" || payload.tier === "base" ? "base" : null;
  const usePlan = order.kind === "subscription" && tier !== null;
  const storedPlan = usePlan && tier ? await planCode(tier) : null;
  const session = await getPaymentProvider().createCheckout({
    orderId,
    amountCents: Number(order.amount_cents),
    currency: "ZAR",
    returnPath: `/start/pay/${orderId}/callback`,
    email: String(payment.customer_email ?? ""),
    callbackUrl: paystackCallbackUrl(orderId),
    reference: String(payment.provider_reference),
    planCode: storedPlan ?? undefined,
    metadata: { order_id: orderId, kind: String(order.kind) },
  });
  await putPayment({
    ...payment,
    id: String(payment.id),
    authorization_url: session.authorizationUrl ?? "",
    access_code: session.accessCode ?? "",
    checkout_mode: usePlan ? "plan" : "once",
  });
  return {
    authorizationUrl: session.authorizationUrl ?? "",
    accessCode: session.accessCode ?? "",
    reference: session.reference,
  };
}
