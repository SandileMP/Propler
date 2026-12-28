import { randomUUID } from "node:crypto";
import { csrfFailure } from "@/lib/csrf";
import { getCompany, putDomain, putMailbox } from "@/lib/data";
import { getDomainProvider } from "@/lib/domains/sample";
import { paystackConfigured } from "@/lib/payments";
import { addonAmountCents, createPendingOrder } from "@/lib/payments/orders";
import { requireCustomer } from "@/lib/require-customer";
import { cleanText } from "@/lib/validation";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const session = await requireCustomer();
  if (!session) return new Response("Sign in required", { status: 401 });
  const form = await request.formData();
  const companyId = String(form.get("company_id") ?? "");
  const company = companyId ? await getCompany(companyId) : null;
  if (!company || company.customer_id !== session.customer.id) return new Response("Not found", { status: 404 });
  const domain = cleanText(form.get("domain"), 120).toLowerCase();
  const mailbox = cleanText(form.get("mailbox"), 64);
  const emailUsers = Math.max(0, Math.min(20, Number(form.get("email_users") ?? 1) || 0));
  const check = await getDomainProvider().check(domain);
  if (paystackConfigured()) {
    if (!check.available) return new Response("Domain is not available", { status: 400 });
    const orderId = await createPendingOrder({
      customerId: session.customer.id,
      companyId,
      email: session.customer.email,
      kind: "addon",
      amountCents: addonAmountCents(true, emailUsers),
      payload: { domain, mailbox, emailUsers, domainPlan: true, registrant: company.legal_name },
    });
    return Response.redirect(new URL(`/start/pay/${orderId}`, request.url), 303);
  }
  const domainId = randomUUID();
  await putDomain({
    id: domainId,
    customer_id: session.customer.id,
    company_id: companyId,
    domain_name: domain,
    status: check.available ? "requested" : "failed",
    registrant_name: company.legal_name,
  });
  await putMailbox({
    id: randomUUID(),
    domain_id: domainId,
    local_part: mailbox,
    display_name: company.legal_name,
    status: "requested",
  });
  return Response.redirect(new URL(`/app/companies/${companyId}`, request.url), 303);
}
