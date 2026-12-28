import { csrfFailure } from "@/lib/csrf";
import { getCompany, getTask, putTask } from "@/lib/data";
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
  const task = taskId ? await getTask(taskId) : null;
  const company = task ? await getCompany(String(task.company_id)) : null;
  if (!task || task.kind !== "csd" || !company || company.customer_id !== session.customer.id || supplier.length < 3) {
    return new Response("Not found", { status: 404 });
  }
  const plus = await companyHasEntitlement(String(task.company_id), "csd");
  if (!plus) {
    return new Response("Base does not include assisted CSD registration. Upgrade to Plus to request that help.", { status: 403 });
  }
  await putTask({
    ...task,
    id: taskId,
    status: "accepted",
    customer_note: `Supplier number ${supplier} recorded for a Plus subscription. No CSD password or OTP was stored.`,
  });
  return Response.redirect(new URL(`/app/companies/${task.company_id}/tasks/${taskId}`, request.url), 303);
}
