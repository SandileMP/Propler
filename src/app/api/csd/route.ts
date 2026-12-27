import { csrfFailure } from "@/lib/csrf";
import { sql, sqlOne } from "@/lib/db";
import { requireCustomer } from "@/lib/require-customer";
import { companyHasEntitlement } from "@/lib/subscriptions";
import { cleanText } from "@/lib/validation";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const session = await requireCustomer();
  if (!session) return new Response("Sign in required", { status: 401 });
  const form = await request.formData();
  const taskId = String(form.get("task_id") ?? "");
  const supplier = cleanText(form.get("supplier_number"), 40);
  const task = await sqlOne<{ id: string; company_id: string }>(
    `select t.id, t.company_id from compliance_tasks t join companies c on c.id = t.company_id
     where t.id = $1 and c.customer_id = $2 and t.kind = 'csd'`,
    [taskId, session.customer.id],
  );
  if (!task || supplier.length < 3) return new Response("Not found", { status: 404 });
  const plus = await companyHasEntitlement(task.company_id, "csd");
  if (!plus) {
    return new Response("Base does not include assisted CSD registration. Upgrade to Plus to request that help.", { status: 403 });
  }
  await sql(
    "update compliance_tasks set status = 'accepted', customer_note = $2, updated_at = now() where id = $1",
    [taskId, `Supplier number ${supplier} recorded for a Plus subscription. No CSD password or OTP was stored.`],
  );
  return Response.redirect(new URL(`/app/companies/${task.company_id}/tasks/${taskId}`, request.url), 303);
}
