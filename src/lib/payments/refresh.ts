import { listSubscriptionsByCustomer, putSubscription, subscriptionByPaystackCode } from "@/lib/data";
import { applyLifecycle } from "./idempotency";
import { paystackConfigured, paystackSecret } from "./paystack";

type RemoteSubscription = {
  subscription_code?: string;
  email_token?: string;
  status?: string;
  quantity?: number;
  plan?: { plan_code?: string };
  customer?: { email?: string };
};

/** Pull subscription status from Paystack when a signed-in customer opens billing. Webhooks remain the primary path. */
export async function refreshPaystackSubscriptions(customerId: string, email: string): Promise<void> {
  if (!paystackConfigured() || !email) return;
  const secret = paystackSecret();
  const response = await fetch(`https://api.paystack.co/customer/${encodeURIComponent(email)}`, {
    headers: { authorization: `Bearer ${secret}` },
  });
  if (!response.ok) return;
  const body = (await response.json()) as { data?: { subscriptions?: RemoteSubscription[] } };
  const localRows = await listSubscriptionsByCustomer(customerId);
  for (const remote of body.data?.subscriptions ?? []) {
    const code = remote.subscription_code ?? "";
    if (!code) continue;
    const local = localRows.find((row) => row.paystack_subscription_code === code) ?? await subscriptionByPaystackCode(code);
    if (!local || local.customer_id !== customerId) continue;
    const mapped = remote.status === "cancelled" || remote.status === "completed"
      ? "subscription.disable"
      : remote.status === "non-renewing"
        ? "subscription.not_renew"
        : remote.status === "attention"
          ? "invoice.payment_failed"
          : "charge.success";
    const next = applyLifecycle(String(local.status), mapped);
    await putSubscription({
      ...local,
      id: String(local.id),
      status: next,
      paystack_email_token: remote.email_token || local.paystack_email_token || "",
      quantity: remote.quantity ?? local.quantity ?? 1,
    });
  }
}
