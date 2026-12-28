import { retention } from "@/config/retention";
import { requireStaff } from "@/lib/admin";
import { writeAudit } from "@/lib/audit";
import { csrfFailure } from "@/lib/csrf";
import { deleteContactBefore, deleteWaitlistBefore } from "@/lib/data";

function cutoffIso(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const staff = await requireStaff();
  if (!staff || staff.role !== "admin") return new Response("Forbidden", { status: 403 });
  await deleteWaitlistBefore(cutoffIso(retention.waitlistDays));
  await deleteContactBefore(cutoffIso(retention.contactDays));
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
