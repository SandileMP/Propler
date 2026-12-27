import { csrfFailure } from "@/lib/csrf";
import { sql, sqlOne } from "@/lib/db";
import { disablePaystackSubscription, paystackConfigured } from "@/lib/payments/paystack";
import { requireCustomer } from "@/lib/require-customer";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const session = await requireCustomer();
  if (!session) return new Response("Sign in required", { status: 401 });
  const form = await request.formData();
  const subscriptionId = String(form.get("subscription_id") ?? "");
  const row = subscriptionId
    ? await sqlOne<{ id: string; paystack_subscription_code: string; paystack_email_token: string; status: string }>(
        "select id, paystack_subscription_code, paystack_email_token, status from subscriptions where id = $1 and customer_id = $2",
        [subscriptionId, session.customer.id],
      )
    : null;
  if (subscriptionId && !row) return new Response("Not found", { status: 404 });
  const targets = row
    ? [row]
    : await sql<{ id: string; paystack_subscription_code: string; paystack_email_token: string; status: string }>(
        "select id, paystack_subscription_code, paystack_email_token, status from subscriptions where customer_id = $1 and status in ('active', 'past_due')",
        [session.customer.id],
      );
  for (const target of targets) {
    if (target.status !== "active" && target.status !== "past_due") continue;
    if (paystackConfigured()) {
      await disablePaystackSubscription(target.paystack_subscription_code, target.paystack_email_token);
    }
    await sql(
      "update subscriptions set status = 'cancel_at_period_end' where id = $1 and customer_id = $2 and status in ('active', 'past_due')",
      [target.id, session.customer.id],
    );
  }
  return Response.redirect(new URL("/app/billing", request.url), 303);
}
