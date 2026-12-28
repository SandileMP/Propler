import { requireStaff } from "@/lib/admin";
import { writeAudit } from "@/lib/audit";
import { csrfFailure } from "@/lib/csrf";
import { getDomain, listChildren, putDomain, putMailbox } from "@/lib/data";
import { domainStatuses } from "@/lib/status";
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
  const domainId = String(form.get("domain_id") ?? "");
  const status = String(form.get("status") ?? "");
  if (!(domainStatuses as readonly string[]).includes(status)) return new Response("Unknown domain status", { status: 400 });
  const row = await getDomain(domainId);
  if (!row) return new Response("Not found", { status: 404 });
  await putDomain({
    ...row,
    id: domainId,
    status,
    dns_notes: cleanText(form.get("dns_notes"), 1000),
  });
  const mailboxStatus = status === "active" ? "active" : status === "creating_mailboxes" ? "creating" : "pending";
  for (const mailbox of await listChildren(`DOMAIN#${domainId}`, "MAILBOX#")) {
    await putMailbox({
      ...mailbox,
      id: text(mailbox.id),
      domain_id: domainId,
      status: mailboxStatus,
    });
  }
  await writeAudit({
    actor: staff.sub,
    action: "domain_status",
    entityType: "domain",
    entityId: domainId,
    before: { status: text(row.status) },
    after: { status },
  });
  return Response.redirect(new URL("/admin/domains", request.url), 303);
}
