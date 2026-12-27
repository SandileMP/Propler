import { retention } from "@/config/retention";
import { requireStaff } from "@/lib/admin";
import { writeAudit } from "@/lib/audit";
import { csrfFailure } from "@/lib/csrf";
import { sql } from "@/lib/db";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const staff = await requireStaff();
  if (!staff || staff.role !== "admin") return new Response("Forbidden", { status: 403 });
  await sql("delete from waitlist_entries where created_at < now() - ($1 || ' days')::interval", [String(retention.waitlistDays)]);
  await sql("delete from contact_messages where created_at < now() - ($1 || ' days')::interval", [String(retention.contactDays)]);
  await writeAudit({
    actor: staff.sub,
    action: "retention_delete",
    entityType: "retention",
    entityId: "waitlist_contact",
    before: { waitlistDays: retention.waitlistDays },
    after: { deleted: true },
  });
  return Response.redirect(new URL("/admin/retention", request.url), 303);
}
