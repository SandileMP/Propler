import { requireStaff } from "@/lib/admin";
import { writeAudit } from "@/lib/audit";
import { csrfFailure } from "@/lib/csrf";
import { sql, sqlOne } from "@/lib/db";
import { domainStatuses } from "@/lib/status";
import { cleanText } from "@/lib/validation";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const staff = await requireStaff();
  if (!staff) return new Response("Forbidden", { status: 403 });
  const form = await request.formData();
  const domainId = String(form.get("domain_id") ?? "");
  const status = String(form.get("status") ?? "");
  if (!(domainStatuses as readonly string[]).includes(status)) return new Response("Unknown domain status", { status: 400 });
  const row = await sqlOne<{ id: string; status: string }>("select id, status from domains where id = $1", [domainId]);
  if (!row) return new Response("Not found", { status: 404 });
  await sql("update domains set status = $2, dns_notes = $3, updated_at = now() where id = $1", [
    domainId,
    status,
    cleanText(form.get("dns_notes"), 1000),
  ]);
  const mailboxStatus = status === "active" ? "active" : status === "creating_mailboxes" ? "creating" : "pending";
  await sql("update mailboxes set status = $2, updated_at = now() where domain_id = $1", [domainId, mailboxStatus]);
  await writeAudit({
    actor: staff.sub,
    action: "domain_status",
    entityType: "domain",
    entityId: domainId,
    before: { status: row.status },
    after: { status },
  });
  return Response.redirect(new URL("/admin/domains", request.url), 303);
}
