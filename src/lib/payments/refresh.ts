import { sql, sqlOne } from "@/lib/db";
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

/** Pull subscription status from Paystack when a signed-in tester opens billing. Webhooks remain the primary path. */
export async function refreshPaystackSubscriptions(customerId: string, email: string): Promise<void> {
  if (!paystackConfigured() || !email) return;
  const secret = paystackSecret();
  const response = await fetch(`https://api.paystack.co/customer/${encodeURIComponent(email)}`, {
    headers: { authorization: `Bearer ${secret}` },
  });
  if (!response.ok) return;
  const body = (await response.json()) as { data?: { subscriptions?: RemoteSubscription[] } };
  for (const remote of body.data?.subscriptions ?? []) {
    const code = remote.subscription_code ?? "";
    if (!code) continue;
    const local = await sqlOne<{ id: string; status: string }>(
      "select id, status from subscriptions where customer_id = $1 and paystack_subscription_code = $2",
      [customerId, code],
    );
    if (!local) continue;
    const mapped = remote.status === "cancelled" || remote.status === "completed"
      ? "subscription.disable"
      : remote.status === "non-renewing"
        ? "subscription.not_renew"
        : remote.status === "attention"
          ? "invoice.payment_failed"
          : "charge.success";
    const next = applyLifecycle(local.status, mapped);
    await sql(
      `update subscriptions set status = $2, paystack_email_token = coalesce(nullif($3, ''), paystack_email_token), quantity = $4 where id = $1`,
      [local.id, next, remote.email_token ?? "", remote.quantity ?? 1],
    );
  }
}
