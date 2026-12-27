import { requireStaff } from "@/lib/admin";
import { csrfFailure } from "@/lib/csrf";
import { sql, sqlOne } from "@/lib/db";
import { refreshCompanyCalendar } from "@/lib/compliance/sync";
import { transitionOrder } from "@/lib/registration";
import { cleanText } from "@/lib/validation";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const staff = await requireStaff();
  if (!staff) return new Response("Forbidden", { status: 403 });
  const form = await request.formData();
  const orderId = String(form.get("order_id") ?? "");
  const status = String(form.get("status") ?? "");
  const error = await transitionOrder(orderId, status, staff.sub, cleanText(form.get("reason"), 300));
  if (error) return new Response(error, { status: 400 });
  if (status === "registered") {
    const order = await sqlOne<{ company_id: string | null }>("select company_id from orders where id = $1", [orderId]);
    if (order?.company_id) {
      await sql(
        `update companies set legal_name = $2, registration_number = $3, incorporated_on = $4, status = 'registered' where id = $1`,
        [order.company_id, cleanText(form.get("company_name")) || "Registered company", cleanText(form.get("registration_number")), cleanText(form.get("registered_on"), 10) || null],
      );
      await refreshCompanyCalendar(order.company_id);
    }
  }
  return Response.redirect(new URL(`/admin/orders/${orderId}`, request.url), 303);
}
