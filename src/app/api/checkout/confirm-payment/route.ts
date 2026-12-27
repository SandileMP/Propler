import { csrfFailure } from "@/lib/csrf";
import { markPaidAndQueue } from "@/lib/registration";
import { requireCustomer } from "@/lib/require-customer";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const session = await requireCustomer();
  if (!session) return new Response("Sign in required", { status: 401 });
  const form = await request.formData();
  const orderId = String(form.get("order_id") ?? "");
  const ok = await markPaidAndQueue(orderId, session.customer.id);
  if (!ok) return new Response("Payment could not be verified", { status: 400 });
  return Response.redirect(new URL(`/app/orders/${orderId}`, request.url), 303);
}
