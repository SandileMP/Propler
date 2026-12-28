import { csrfFailure } from "@/lib/csrf";
import { getSubscription, listSubscriptionsByCustomer, putSubscription } from "@/lib/data";
import { disablePaystackSubscription, paystackConfigured } from "@/lib/payments/paystack";
import { requireCustomer } from "@/lib/require-customer";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const session = await requireCustomer();
  if (!session) return new Response("Sign in required", { status: 401 });
  const form = await request.formData();
  const subscriptionId = String(form.get("subscription_id") ?? "");
  const row = subscriptionId ? await getSubscription(subscriptionId) : null;
  if (subscriptionId && (!row || row.customer_id !== session.customer.id)) return new Response("Not found", { status: 404 });
  const targets = row
    ? [row]
    : (await listSubscriptionsByCustomer(session.customer.id)).filter((item) => item.status === "active" || item.status === "past_due");
  for (const target of targets) {
    if (target.status !== "active" && target.status !== "past_due") continue;
    if (paystackConfigured()) {
      await disablePaystackSubscription(String(target.paystack_subscription_code ?? ""), String(target.paystack_email_token ?? ""));
    }
    const current = await getSubscription(String(target.id));
    if (!current || current.customer_id !== session.customer.id) continue;
    if (current.status !== "active" && current.status !== "past_due") continue;
    await putSubscription({
      ...current,
      id: String(current.id),
      status: "cancel_at_period_end",
    });
  }
  return Response.redirect(new URL("/app/billing", request.url), 303);
}
