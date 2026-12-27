import { randomUUID } from "node:crypto";
import { requireStaff } from "@/lib/admin";
import { writeAudit } from "@/lib/audit";
import { csrfFailure } from "@/lib/csrf";
import { sql, sqlOne } from "@/lib/db";
import { canTransitionFiling, filingStatuses } from "@/lib/status";
import { cleanText } from "@/lib/validation";

async function filingBlocker(orderId: string | null): Promise<string | null> {
  if (!orderId) return null;
  const order = await sqlOne<{ status: string; application_id: string | null }>(
    "select status, application_id from orders where id = $1",
    [orderId],
  );
  if (!order) return "Order not found";
  const payment = await sqlOne<{ status: string }>(
    "select status from payments where order_id = $1 order by created_at desc limit 1",
    [orderId],
  );
  if (payment?.status !== "paid") return "Payment must be verified before filing.";
  if (!order.application_id) return null;
  const pendingKyc = await sqlOne<{ count: string }>(
    `select count(*)::text as count
     from application_people ap
     join person_kyc k on k.person_id = ap.person_id
     where ap.application_id = $1 and ap.role = 'director' and k.status <> 'verified'`,
    [order.application_id],
  );
  if (Number(pendingKyc?.count ?? 0) > 0) return "Each director must be verified before filing.";
  const mandate = await sqlOne<{ id: string }>("select id from mandates where application_id = $1", [order.application_id]);
  if (!mandate) return "The filing mandate is missing.";
  const owner = await sqlOne<{ id: string }>(
    "select id from beneficial_owners where application_id = $1 and length(trim(full_name)) > 1",
    [order.application_id],
  );
  if (!owner) return "Beneficial ownership details are missing.";
  return null;
}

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
    const next = task.status === "ready" ? "in_progress" : task.status;
    const claimed = await sqlOne<{ id: string }>(
      `update compliance_tasks set assignee_sub = $2, assigned_at = now(), status = $3, lock_token = $4, sla_due_at = coalesce(sla_due_at, now() + interval '2 days'), updated_at = now()
       where id = $1 and (assignee_sub is null or assignee_sub = $2)
       returning id`,
      [taskId, staff.sub, next, randomUUID()],
    );
    if (!claimed) return new Response("Already claimed", { status: 409 });
    await writeAudit({
      actor: staff.sub,
      action: "task_claim",
      orderId: task.order_id,
      entityType: "compliance_task",
      entityId: taskId,
      before: { status: task.status, assignee: task.assignee_sub },
      after: { status: next, assignee: staff.sub },
    });
  } else {
    if (task.assignee_sub !== staff.sub) return new Response("Claim this task before filing it.", { status: 409 });
    if (action === "submitted" || action === "accepted") {
      const blocker = await filingBlocker(task.order_id);
      if (blocker) return new Response(blocker, { status: 409 });
    }
    const reference = cleanText(form.get("reference"), 80);
    if (action === "accepted" && reference.length < 2) return new Response("Authority reference required", { status: 400 });
    const known = (filingStatuses as readonly string[]).includes(task.status);
    if (known && !canTransitionFiling(task.status, action)) return new Response("That status change is not allowed", { status: 409 });
    if (!known && !(filingStatuses as readonly string[]).includes(action)) return new Response("Unknown status", { status: 400 });
    await sql("update compliance_tasks set status = $2, internal_note = $3, updated_at = now() where id = $1", [
      taskId,
      action,
      cleanText(form.get("note"), 1000),
    ]);
    if (action === "submitted" || action === "accepted") {
      await sql(
        `insert into filing_records (id, task_id, method, portal, submitted_at, authority_reference, staff_minutes, actor_sub)
         values ($1,$2,$3,$4,now(),$5,$6,$7)`,
        [randomUUID(), taskId, cleanText(form.get("method"), 40), cleanText(form.get("portal"), 40), reference, Number(form.get("minutes") ?? 0), staff.sub],
      );
    }
    if (action === "awaiting_customer_data") {
      const owner = await sqlOne<{ customer_id: string }>(
        "select c.customer_id from compliance_tasks t join companies c on c.id = t.company_id where t.id = $1",
        [taskId],
      );
      if (owner) {
        const { notifyCustomer } = await import("@/lib/email/send");
        await notifyCustomer(owner.customer_id, { kind: "document_request", item: task.kind });
      }
    }
    await writeAudit({
      actor: staff.sub,
      action: "task_update",
      orderId: task.order_id,
      entityType: "compliance_task",
      entityId: taskId,
      before: { status: task.status },
      after: { status: action },
      detail: `${task.kind} ${action}`,
    });
  }
  return Response.redirect(new URL(`/admin/tasks/${taskId}`, request.url), 303);
}
