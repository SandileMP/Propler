import { randomUUID } from "node:crypto";
import { requireStaff } from "@/lib/admin";
import { csrfFailure } from "@/lib/csrf";
import { sql, sqlOne } from "@/lib/db";
import { canApproveRefund } from "@/lib/roles";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const staff = await requireStaff();
  if (!staff || !canApproveRefund(staff.role)) return new Response("Forbidden", { status: 403 });
  const form = await request.formData();
  const paymentId = String(form.get("payment_id") ?? "");
  const payment = await sqlOne<{ id: string; amount_cents: number; order_id: string }>(
    "select id, amount_cents, order_id from payments where id = $1 and status = 'paid'",
    [paymentId],
  );
  if (!payment) return new Response("Not found", { status: 404 });
  await sql("update payments set status = 'refunded', updated_at = now() where id = $1", [paymentId]);
  await sql(
    "insert into refunds (id, payment_id, amount_cents, status, reason, approved_by) values ($1,$2,$3,'refunded','Sample refund',$4)",
    [randomUUID(), paymentId, payment.amount_cents, staff.sub],
  );
  await sql("update orders set status = 'refunded', updated_at = now() where id = $1", [payment.order_id]);
  return Response.redirect(new URL("/admin/payments", request.url), 303);
}
