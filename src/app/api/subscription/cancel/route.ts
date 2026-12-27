import { csrfFailure } from "@/lib/csrf";
import { sql } from "@/lib/db";
import { disablePaystackSubscription, paystackConfigured } from "@/lib/payments/paystack";
import { requireCustomer } from "@/lib/require-customer";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const session = await requireCustomer();
  if (!session) return new Response("Sign in required", { status: 401 });
  if (paystackConfigured()) {
    const rows = await sql<{ paystack_subscription_code: string; paystack_email_token: string }>(
      "select paystack_subscription_code, paystack_email_token from subscriptions where customer_id = $1 and status = 'active'",
      [session.customer.id],
    );
    for (const row of rows) {
      await disablePaystackSubscription(row.paystack_subscription_code, row.paystack_email_token);
    }
  }
  await sql(
    "update subscriptions set status = 'cancel_at_period_end' where customer_id = $1 and status = 'active'",
    [session.customer.id],
  );
  return Response.redirect(new URL("/app/billing", request.url), 303);
}
