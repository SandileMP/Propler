import { csrfFailure } from "@/lib/csrf";
import { sql } from "@/lib/db";
import { requireCustomer } from "@/lib/require-customer";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const session = await requireCustomer();
  if (!session) return new Response("Sign in required", { status: 401 });
  await sql(
    "update subscriptions set status = 'cancel_at_period_end' where customer_id = $1 and status = 'active'",
    [session.customer.id],
  );
  return Response.redirect(new URL("/app/billing", request.url), 303);
}
