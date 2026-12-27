import { randomUUID } from "node:crypto";
import { requireStaff } from "@/lib/admin";
import { csrfFailure } from "@/lib/csrf";
import { sql, sqlOne } from "@/lib/db";
import { cleanText } from "@/lib/validation";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const staff = await requireStaff();
  if (!staff) return new Response("Forbidden", { status: 403 });
  const form = await request.formData();
  const taskId = String(form.get("task_id") ?? "");
  const task = await sqlOne<{ id: string; kind: string; status: string; assignee_sub: string | null; order_id: string | null }>(
    "select id, kind, status, assignee_sub, order_id from compliance_tasks where id = $1",
    [taskId],
  );
  if (!task) return new Response("Not found", { status: 404 });
  if (task.kind === "csd") {
    const tier = await sqlOne<{ tier: string }>(
      `select s.tier from compliance_tasks t
       join subscriptions s on s.company_id = t.company_id
       where t.id = $1 and s.status in ('active', 'cancel_at_period_end')
       order by s.created_at desc limit 1`,
      [taskId],
    );
    if (tier?.tier !== "plus") return new Response("CSD stays customer-led unless the company is on Plus", { status: 403 });
  }
  const action = String(form.get("action") ?? "");
  if (action === "claim") {
    if (task.assignee_sub && task.assignee_sub !== staff.sub) return new Response("Already claimed", { status: 409 });
    await sql("update compliance_tasks set assignee_sub = $2, status = 'in_progress', lock_token = $3, updated_at = now() where id = $1", [
      taskId,
      staff.sub,
      randomUUID(),
    ]);
  } else {
    const reference = cleanText(form.get("reference"), 80);
    if (action === "accepted" && reference.length < 2) return new Response("Authority reference required", { status: 400 });
    const next = ["in_progress", "submitted", "accepted", "blocked"].includes(action) ? action : task.status;
    await sql("update compliance_tasks set status = $2, internal_note = $3, updated_at = now() where id = $1", [
      taskId,
      next,
      cleanText(form.get("note"), 1000),
    ]);
    if (action === "submitted" || action === "accepted") {
      await sql(
        `insert into filing_records (id, task_id, method, portal, submitted_at, authority_reference, staff_minutes, actor_sub)
         values ($1,$2,$3,$4,now(),$5,$6,$7)`,
        [randomUUID(), taskId, cleanText(form.get("method"), 40), cleanText(form.get("portal"), 40), reference, Number(form.get("minutes") ?? 0), staff.sub],
      );
    }
  }
  if (task.order_id) {
    await sql(
      "insert into audit_events (id, order_id, actor_sub, action, detail) values ($1,$2,$3,$4,$5)",
      [randomUUID(), task.order_id, staff.sub, "task_update", `${task.kind} ${action}`],
    );
  }
  return Response.redirect(new URL(`/admin/tasks/${taskId}`, request.url), 303);
}
