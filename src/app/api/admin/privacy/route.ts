import { requireStaff } from "@/lib/admin";
import { writeAudit } from "@/lib/audit";
import { csrfFailure } from "@/lib/csrf";
import { sql, sqlOne } from "@/lib/db";
import { deleteCustomerData, exportCustomerData } from "@/lib/privacy";
import { canDeletePersonalData } from "@/lib/roles";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const staff = await requireStaff();
  if (!staff) return new Response("Forbidden", { status: 403 });
  const form = await request.formData();
  const id = String(form.get("request_id") ?? "");
  const action = String(form.get("action") ?? "");
  const row = await sqlOne<{ id: string; customer_id: string; kind: string; status: string }>(
    "select id, customer_id, kind, status from privacy_requests where id = $1",
    [id],
  );
  if (!row) return new Response("Not found", { status: 404 });
  if (action === "export") {
    const exported = await exportCustomerData(row.customer_id);
    await sql("update privacy_requests set status = 'completed', completed_at = now(), operator_sub = $2, export_json = $3::jsonb where id = $1", [
      id,
      staff.sub,
      JSON.stringify(exported),
    ]);
  } else if (action === "delete") {
    if (!canDeletePersonalData(staff.role)) return new Response("Only an admin can delete personal data", { status: 403 });
    await deleteCustomerData(row.customer_id);
    await sql("update privacy_requests set status = 'completed', completed_at = now(), operator_sub = $2 where id = $1", [id, staff.sub]);
  } else if (action === "close") {
    await sql("update privacy_requests set status = 'completed', completed_at = now(), operator_sub = $2 where id = $1", [id, staff.sub]);
  } else {
    return new Response("Unknown action", { status: 400 });
  }
  await writeAudit({
    actor: staff.sub,
    action: `privacy_${action}`,
    entityType: "privacy_request",
    entityId: id,
    before: { status: row.status },
    after: { status: "completed" },
  });
  return Response.redirect(new URL("/admin/privacy", request.url), 303);
}
