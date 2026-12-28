import { requireStaff } from "@/lib/admin";
import { csrfFailure } from "@/lib/csrf";
import { getCompany, getOrder, listDocumentsByOrder, listTasksByCompany, putCompany, putTask } from "@/lib/data";
import { refreshCompanyCalendar } from "@/lib/compliance/sync";
import { initialBoDue } from "@/lib/deadlines";
import { holidaySet } from "@/lib/holidays";
import { transitionOrder } from "@/lib/registration";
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
  const orderId = String(form.get("order_id") ?? "");
  const status = String(form.get("status") ?? "");
  const registeredOn = cleanText(form.get("registered_on"), 10);
  if (status === "registered") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(registeredOn)) return new Response("Enter the registration date.", { status: 400 });
    const certificate = (await listDocumentsByOrder(orderId)).find((row) =>
      text(row.kind) === "cor_14_3" && text(row.upload_status) === "ready" && text(row.scan_status) === "clean",
    );
    if (!certificate) return new Response("Upload the CoR 14.3 before marking the company registered.", { status: 400 });
  }
  const error = await transitionOrder(orderId, status, staff.sub, cleanText(form.get("reason"), 300));
  if (error) return new Response(error, { status: 400 });
  if (status === "registered") {
    const order = await getOrder(orderId);
    const companyId = text(order?.company_id);
    if (companyId) {
      const company = await getCompany(companyId);
      if (company) {
        await putCompany({
          ...company,
          id: companyId,
          legal_name: cleanText(form.get("company_name")) || "Registered company",
          registration_number: cleanText(form.get("registration_number")),
          incorporated_on: registeredOn,
          status: "registered",
        });
      }
      await refreshCompanyCalendar(companyId);
      const holidays = holidaySet();
      const dueOn = initialBoDue(registeredOn, holidays);
      for (const task of await listTasksByCompany(companyId)) {
        if (text(task.order_id) !== orderId || text(task.kind) !== "initial_beneficial_ownership") continue;
        await putTask({
          ...task,
          id: text(task.id),
          due_on: dueOn,
          status: text(task.status) === "scheduled" ? "ready" : text(task.status),
        });
      }
    }
  }
  return Response.redirect(new URL(`/admin/orders/${orderId}`, request.url), 303);
}
