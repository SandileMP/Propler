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
  const registeredOn = cleanText(form.get("registered_on"), 10);
  if (status === "registered") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(registeredOn)) return new Response("Enter the registration date.", { status: 400 });
    const certificate = await sqlOne<{ id: string }>(
      "select id from documents where order_id = $1 and kind = 'cor_14_3' and upload_status = 'ready' and scan_status = 'clean'",
      [orderId],
    );
    if (!certificate) return new Response("Upload the CoR 14.3 before marking the company registered.", { status: 400 });
  }
  const error = await transitionOrder(orderId, status, staff.sub, cleanText(form.get("reason"), 300));
  if (error) return new Response(error, { status: 400 });
  if (status === "registered") {
    const order = await sqlOne<{ company_id: string | null }>("select company_id from orders where id = $1", [orderId]);
    if (order?.company_id) {
      await sql(
        `update companies set legal_name = $2, registration_number = $3, incorporated_on = $4, status = 'registered' where id = $1`,
        [order.company_id, cleanText(form.get("company_name")) || "Registered company", cleanText(form.get("registration_number")), registeredOn],
      );
      await refreshCompanyCalendar(order.company_id);
      const holidays = new Set(
        (await sql<{ holiday_on: string }>("select holiday_on::text as holiday_on from public_holidays")).map((row) => row.holiday_on.slice(0, 10)),
      );
      const { initialBoDue } = await import("@/lib/deadlines");
      await sql(
        `update compliance_tasks set due_on = $2, status = case when status = 'scheduled' then 'ready' else status end, updated_at = now()
         where order_id = $1 and kind = 'initial_beneficial_ownership'`,
        [orderId, initialBoDue(registeredOn, holidays)],
      );
    }
  }
  return Response.redirect(new URL(`/admin/orders/${orderId}`, request.url), 303);
}
