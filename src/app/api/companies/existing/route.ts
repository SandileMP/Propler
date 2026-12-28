import { randomUUID } from "node:crypto";
import { csrfFailure } from "@/lib/csrf";
import { putCompany } from "@/lib/data";
import { refreshCompanyCalendar } from "@/lib/compliance/sync";
import { requireCustomer } from "@/lib/require-customer";
import { cleanText } from "@/lib/validation";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const session = await requireCustomer();
  if (!session) return new Response("Sign in required", { status: 401 });
  const form = await request.formData();
  const id = randomUUID();
  await putCompany({
    id,
    customer_id: session.customer.id,
    legal_name: cleanText(form.get("legal_name")),
    registration_number: cleanText(form.get("registration_number")),
    incorporated_on: cleanText(form.get("registered_on"), 10),
    status: "registered",
    sample: false,
  });
  await refreshCompanyCalendar(id);
  return Response.redirect(new URL(`/app/companies/${id}`, request.url), 303);
}
