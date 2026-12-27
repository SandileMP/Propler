import { randomUUID } from "node:crypto";
import { csrfFailure } from "@/lib/csrf";
import { sql, sqlOne } from "@/lib/db";
import { getDomainProvider } from "@/lib/domains/sample";
import { requireCustomer } from "@/lib/require-customer";
import { cleanText } from "@/lib/validation";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const session = await requireCustomer();
  if (!session) return new Response("Sign in required", { status: 401 });
  const form = await request.formData();
  const companyId = String(form.get("company_id") ?? "");
  const company = await sqlOne<{ id: string; legal_name: string }>(
    "select id, legal_name from companies where id = $1 and customer_id = $2",
    [companyId, session.customer.id],
  );
  if (!company) return new Response("Not found", { status: 404 });
  const domain = cleanText(form.get("domain"), 120).toLowerCase();
  const check = await getDomainProvider().check(domain);
  const domainId = randomUUID();
  await sql(
    `insert into domains (id, customer_id, company_id, domain_name, status, registrant_name)
     values ($1,$2,$3,$4,$5,$6)`,
    [domainId, session.customer.id, companyId, domain, check.available ? "requested" : "failed", company.legal_name],
  );
  await sql(
    `insert into mailboxes (id, domain_id, local_part, display_name, status) values ($1,$2,$3,$4,'requested')`,
    [randomUUID(), domainId, cleanText(form.get("mailbox"), 64), company.legal_name],
  );
  return Response.redirect(new URL(`/app/companies/${companyId}`, request.url), 303);
}
