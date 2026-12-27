import { requireStaff } from "@/lib/admin";
import { writeAudit } from "@/lib/audit";
import { csrfFailure } from "@/lib/csrf";
import { sql, sqlOne } from "@/lib/db";
import { canSeeFullId } from "@/lib/roles";
import { cleanText } from "@/lib/validation";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const staff = await requireStaff();
  if (!staff) return new Response("Forbidden", { status: 403 });
  const form = await request.formData();
  const personId = String(form.get("person_id") ?? "");
  const action = String(form.get("action") ?? "");
  const row = await sqlOne<{ person_id: string; status: string; liveness_status: string }>(
    "select person_id, status, liveness_status from person_kyc where person_id = $1",
    [personId],
  );
  if (!row) return new Response("Not found", { status: 404 });
  const next = action === "approve" ? "verified" : action === "reject" ? "failed" : action === "resubmit" ? "resubmission_required" : "";
  if (!next) return new Response("Unknown review action", { status: 400 });
  if (!canSeeFullId(staff.role) && staff.role !== "operator") return new Response("Forbidden", { status: 403 });
  await sql(
    `update person_kyc set status = $2, reviewed_by = $3, reviewed_at = now(), review_note = $4, updated_at = now() where person_id = $1`,
    [personId, next, staff.sub, cleanText(form.get("note"), 500)],
  );
  await writeAudit({
    actor: staff.sub,
    action: "kyc_review",
    entityType: "person_kyc",
    entityId: personId,
    before: row,
    after: { status: next },
    detail: cleanText(form.get("note"), 500),
  });
  return Response.redirect(new URL("/admin/kyc", request.url), 303);
}
