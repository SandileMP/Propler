import { randomUUID } from "node:crypto";
import { csrfFailure } from "@/lib/csrf";
import { sql } from "@/lib/db";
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
  await sql(
    `insert into companies (id, customer_id, legal_name, registration_number, incorporated_on, status, sample)
     values ($1,$2,$3,$4,$5,'registered',true)`,
    [id, session.customer.id, cleanText(form.get("legal_name")), cleanText(form.get("registration_number")), cleanText(form.get("registered_on"), 10)],
  );
  await refreshCompanyCalendar(id);
  return Response.redirect(new URL(`/app/companies/${id}`, request.url), 303);
}
