import { checkoutEnabled } from "@/config/launch";
import { csrfFailure } from "@/lib/csrf";
import { getOrder } from "@/lib/data";
import { paystackConfigured } from "@/lib/payments";
import { fulfillPaidOrder } from "@/lib/payments/fulfill";
import { requireCustomer } from "@/lib/require-customer";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const session = await requireCustomer();
  if (!session) return new Response("Sign in required", { status: 401 });
  if (paystackConfigured() || checkoutEnabled()) {
    return new Response("Complete the Paystack checkout. This button cannot mark a Paystack order paid.", { status: 403 });
  }
  const form = await request.formData();
  const orderId = String(form.get("order_id") ?? "");
  const ok = await fulfillPaidOrder(orderId, session.customer.id);
  if (!ok) return new Response("Payment could not be verified", { status: 400 });
  const order = await getOrder(orderId);
  const next = order?.kind === "registration" ? `/app/orders/${orderId}` : "/app/billing";
  return Response.redirect(new URL(next, request.url), 303);
}
