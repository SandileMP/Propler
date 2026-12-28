import { requireStaff } from "@/lib/admin";
import { writeAudit } from "@/lib/audit";
import { csrfFailure } from "@/lib/csrf";
import { getKyc, putKyc } from "@/lib/data";
import { canSeeFullId } from "@/lib/roles";
import { cleanText } from "@/lib/validation";

function text(value: unknown): string {
  return value == null ? "" : String(value);
}

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const staff = await requireStaff();
  if (!staff) return new Response("Forbidden", { status: 403 });
  const form = await request.formData();
  const personId = String(form.get("person_id") ?? "");
  const action = String(form.get("action") ?? "");
  const row = await getKyc(personId);
  if (!row) return new Response("Not found", { status: 404 });
  const next = action === "approve" ? "verified" : action === "reject" ? "failed" : action === "resubmit" ? "resubmission_required" : "";
  if (!next) return new Response("Unknown review action", { status: 400 });
  if (!canSeeFullId(staff.role) && staff.role !== "operator") return new Response("Forbidden", { status: 403 });
  const note = cleanText(form.get("note"), 500);
  await putKyc({
    ...row,
    id: text(row.id) || personId,
    person_id: personId,
    status: next,
    reviewed_by: staff.sub,
    reviewed_at: new Date().toISOString(),
    review_note: note,
  });
  await writeAudit({
    actor: staff.sub,
    action: "kyc_review",
    entityType: "person_kyc",
    entityId: personId,
    before: { person_id: personId, status: text(row.status), liveness_status: text(row.liveness_status) },
    after: { status: next },
    detail: note,
  });
  return Response.redirect(new URL("/admin/kyc", request.url), 303);
}
