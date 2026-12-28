import { requireStaff } from "@/lib/admin";
import { writeAudit } from "@/lib/audit";
import { csrfFailure } from "@/lib/csrf";
import { getOrder } from "@/lib/data";
import { saveUploadedDocument, uploadAllowed } from "@/lib/documents/store";

function text(value: unknown): string {
  return value == null ? "" : String(value);
}

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const staff = await requireStaff();
  if (!staff) return new Response("Forbidden", { status: 403 });
  const form = await request.formData();
  const orderId = String(form.get("order_id") ?? "");
  const order = await getOrder(orderId);
  if (!order) return new Response("Not found", { status: 404 });
  const file = form.get("certificate");
  if (!(file instanceof File) || !uploadAllowed(file)) {
    return new Response("Upload a PDF, JPEG or PNG under 2 MB.", { status: 400 });
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const documentId = await saveUploadedDocument({
    customerId: text(order.customer_id),
    orderId: text(order.id),
    companyId: order.company_id ? text(order.company_id) : null,
    kind: "cor_14_3",
    filename: file.name,
    mime: file.type,
    bytes,
    uploadedBy: staff.sub,
  });
  await writeAudit({
    actor: staff.sub,
    action: "cor_14_3_upload",
    orderId: text(order.id),
    entityType: "document",
    entityId: documentId,
    after: { kind: "cor_14_3", filename: file.name },
  });
  return Response.redirect(new URL(`/admin/orders/${text(order.id)}`, request.url), 303);
}
