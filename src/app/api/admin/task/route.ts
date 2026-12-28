import { randomUUID } from "node:crypto";
import { requireStaff } from "@/lib/admin";
import { writeAudit } from "@/lib/audit";
import { csrfFailure } from "@/lib/csrf";
import {
  getCompany,
  getKyc,
  getOrder,
  getTask,
  latestPayment,
  listApplicationPeople,
  listChildren,
  listSubscriptionsByCompany,
  putFiling,
  putTask,
} from "@/lib/data";
import { canTransitionFiling, filingStatuses } from "@/lib/status";
import { cleanText } from "@/lib/validation";

function text(value: unknown): string {
  return value == null ? "" : String(value);
}

async function filingBlocker(orderId: string | null): Promise<string | null> {
  if (!orderId) return null;
  const order = await getOrder(orderId);
  if (!order) return "Order not found";
  const payment = await latestPayment(orderId);
  if (text(payment?.status) !== "paid") return "Payment must be verified before filing.";
  const applicationId = text(order.application_id);
  if (!applicationId) return null;
  const directors = await listApplicationPeople(applicationId, "director");
  for (const director of directors) {
    const kyc = await getKyc(text(director.person_id));
    if (text(kyc?.status) !== "verified") return "Each director must be verified before filing.";
  }
  const mandates = await listChildren(`APP#${applicationId}`, "MANDATE#");
  if (mandates.length === 0) return "The filing mandate is missing.";
  const owners = await listChildren(`APP#${applicationId}`, "BO#");
  if (!owners.some((row) => text(row.full_name).trim().length > 1)) return "Beneficial ownership details are missing.";
  return null;
}

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const staff = await requireStaff();
  if (!staff) return new Response("Forbidden", { status: 403 });
  const form = await request.formData();
  const taskId = String(form.get("task_id") ?? "");
  const task = await getTask(taskId);
  if (!task) return new Response("Not found", { status: 404 });
  if (text(task.kind) === "csd") {
    const subscription = (await listSubscriptionsByCompany(text(task.company_id)))
      .find((row) => ["active", "cancel_at_period_end"].includes(text(row.status)));
    if (text(subscription?.tier) !== "plus") return new Response("CSD stays customer-led unless the company is on Plus", { status: 403 });
  }
  const action = String(form.get("action") ?? "");
  if (action === "claim") {
    const current = await getTask(taskId);
    if (!current) return new Response("Not found", { status: 404 });
    const assignee = text(current.assignee_sub);
    if (assignee && assignee !== staff.sub) return new Response("Already claimed", { status: 409 });
    const next = text(current.status) === "ready" ? "in_progress" : text(current.status);
    const slaDueAt = text(current.sla_due_at) || new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
    await putTask({
      ...current,
      id: taskId,
      assignee_sub: staff.sub,
      assigned_at: new Date().toISOString(),
      status: next,
      lock_token: randomUUID(),
      sla_due_at: slaDueAt,
    });
    await writeAudit({
      actor: staff.sub,
      action: "task_claim",
      orderId: text(task.order_id) || null,
      entityType: "compliance_task",
      entityId: taskId,
      before: { status: text(task.status), assignee: task.assignee_sub ?? null },
      after: { status: next, assignee: staff.sub },
    });
  } else {
    if (text(task.assignee_sub) !== staff.sub) return new Response("Claim this task before filing it.", { status: 409 });
    if (action === "submitted" || action === "accepted") {
      const blocker = await filingBlocker(text(task.order_id) || null);
      if (blocker) return new Response(blocker, { status: 409 });
    }
    const reference = cleanText(form.get("reference"), 80);
    if (action === "accepted" && reference.length < 2) return new Response("Authority reference required", { status: 400 });
    const known = (filingStatuses as readonly string[]).includes(text(task.status));
    if (known && !canTransitionFiling(text(task.status), action)) return new Response("That status change is not allowed", { status: 409 });
    if (!known && !(filingStatuses as readonly string[]).includes(action)) return new Response("Unknown status", { status: 400 });
    await putTask({
      ...task,
      id: taskId,
      status: action,
      internal_note: cleanText(form.get("note"), 1000),
    });
    if (action === "submitted" || action === "accepted") {
      await putFiling({
        id: randomUUID(),
        task_id: taskId,
        method: cleanText(form.get("method"), 40),
        portal: cleanText(form.get("portal"), 40),
        submitted_at: new Date().toISOString(),
        authority_reference: reference,
        staff_minutes: Number(form.get("minutes") ?? 0),
        actor_sub: staff.sub,
      });
    }
    if (action === "awaiting_customer_data") {
      const company = task.company_id ? await getCompany(text(task.company_id)) : null;
      const customerId = text(company?.customer_id);
      if (customerId) {
        const { notifyCustomer } = await import("@/lib/email/send");
        await notifyCustomer(customerId, { kind: "document_request", item: text(task.kind) });
      }
    }
    await writeAudit({
      actor: staff.sub,
      action: "task_update",
      orderId: text(task.order_id) || null,
      entityType: "compliance_task",
      entityId: taskId,
      before: { status: text(task.status) },
      after: { status: action },
      detail: `${text(task.kind)} ${action}`,
    });
  }
  return Response.redirect(new URL(`/admin/tasks/${taskId}`, request.url), 303);
}
