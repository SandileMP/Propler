import { requireStaff } from "@/lib/admin";
import { writeAudit } from "@/lib/audit";
import { csrfFailure } from "@/lib/csrf";
import { getPrivacyRequest, putPrivacyRequest } from "@/lib/data";
import { deleteCustomerData, exportCustomerData } from "@/lib/privacy";
import { canDeletePersonalData } from "@/lib/roles";

function text(value: unknown): string {
  return value == null ? "" : String(value);
}

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const staff = await requireStaff();
  if (!staff) return new Response("Forbidden", { status: 403 });
  const form = await request.formData();
  const id = String(form.get("request_id") ?? "");
  const action = String(form.get("action") ?? "");
  const row = await getPrivacyRequest(id);
  if (!row) return new Response("Not found", { status: 404 });
  const completedAt = new Date().toISOString();
  if (action === "export") {
    const exported = await exportCustomerData(text(row.customer_id));
    await putPrivacyRequest({
      ...row,
      id,
      status: "completed",
      completed_at: completedAt,
      operator_sub: staff.sub,
      export_json: exported,
    });
  } else if (action === "delete") {
    if (!canDeletePersonalData(staff.role)) return new Response("Only an admin can delete personal data", { status: 403 });
    await deleteCustomerData(text(row.customer_id));
    await putPrivacyRequest({
      ...row,
      id,
      status: "completed",
      completed_at: completedAt,
      operator_sub: staff.sub,
    });
  } else if (action === "close") {
    await putPrivacyRequest({
      ...row,
      id,
      status: "completed",
      completed_at: completedAt,
      operator_sub: staff.sub,
    });
  } else {
    return new Response("Unknown action", { status: 400 });
  }
  await writeAudit({
    actor: staff.sub,
    action: `privacy_${action}`,
    entityType: "privacy_request",
    entityId: id,
    before: { status: text(row.status) },
    after: { status: "completed" },
  });
  return Response.redirect(new URL("/admin/privacy", request.url), 303);
}
