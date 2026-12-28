import { randomUUID } from "node:crypto";
import { requireStaff } from "@/lib/admin";
import { csrfFailure } from "@/lib/csrf";
import { getOrder, getPayment, putOrder, putPayment, putRefund } from "@/lib/data";
import { canApproveRefund } from "@/lib/roles";

function text(value: unknown): string {
  return value == null ? "" : String(value);
}

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const staff = await requireStaff();
  if (!staff || !canApproveRefund(staff.role)) return new Response("Forbidden", { status: 403 });
  const form = await request.formData();
  const paymentId = String(form.get("payment_id") ?? "");
  const payment = await getPayment(paymentId);
  if (!payment || text(payment.status) !== "paid") return new Response("Not found", { status: 404 });
  await putPayment({
    ...payment,
    id: paymentId,
    status: "refunded",
  });
  await putRefund({
    id: randomUUID(),
    payment_id: paymentId,
    amount_cents: Number(payment.amount_cents ?? 0),
    status: "refunded",
    reason: "Operator refund",
    approved_by: staff.sub,
  });
  const orderId = text(payment.order_id);
  const order = orderId ? await getOrder(orderId) : null;
  if (order) {
    await putOrder({
      ...order,
      id: orderId,
      status: "refunded",
    });
  }
  const reference = text(payment.provider_reference);
  if (reference) {
    const { retractOfflineConversion } = await import("@/lib/conversions");
    await retractOfflineConversion(reference, "refund");
  }
  return Response.redirect(new URL("/admin/payments", request.url), 303);
}
