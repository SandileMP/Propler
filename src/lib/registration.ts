import { randomUUID } from "node:crypto";
import { offer } from "@/config/offer";
import { checkoutTotal, pricing, type SubscriptionTier } from "@/config/pricing";
import { productForTask, productForTier } from "@/config/catalogue";
import { entitlementsFor } from "./subscriptions";
import { audit, addEvent } from "./checkout";
import { encryptField, contentHash } from "./crypto-fields";
import { sql, sqlOne } from "./db";
import { getKycProvider } from "./kyc/sample";
import { getPaymentProvider } from "./payments";
import { canTransitionRegistration } from "./status";
import { maskId } from "./synthetic";

export type Application = {
  id: string;
  customer_id: string;
  status: string;
  with_name: boolean;
  names: string[];
  fallback: string;
  eligibility: Record<string, unknown>;
  company_details: Record<string, unknown>;
  data_version: number;
};

function asObject(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
  if (typeof value === "string") {
    try { return JSON.parse(value) as Record<string, unknown>; } catch { return {}; }
  }
  return {};
}

function asNames(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string") {
    try { return JSON.parse(value) as string[]; } catch { return []; }
  }
  return [];
}

export async function createApplication(customerId: string): Promise<string> {
  const id = randomUUID();
  await sql(
    `insert into registration_applications (id, customer_id, status) values ($1, $2, 'draft')`,
    [id, customerId],
  );
  return id;
}

export async function getApplication(id: string, customerId: string): Promise<Application | null> {
  const row = await sqlOne<Application & { names: unknown; eligibility: unknown; company_details: unknown }>(
    "select * from registration_applications where id = $1 and customer_id = $2",
    [id, customerId],
  );
  if (!row) return null;
  return {
    ...row,
    names: asNames(row.names),
    eligibility: asObject(row.eligibility),
    company_details: asObject(row.company_details),
  };
}

export async function updateApplication(id: string, customerId: string, patch: Record<string, unknown>): Promise<void> {
  const keys = Object.keys(patch);
  const sets = keys.map((key, index) => `${key} = $${index + 3}`);
  const values = keys.map((key) => {
    const value = patch[key];
    return value !== null && typeof value === "object" ? JSON.stringify(value) : value;
  });
  await sql(
    `update registration_applications set ${sets.join(", ")}, data_version = data_version + 1, updated_at = now() where id = $1 and customer_id = $2`,
    [id, customerId, ...values],
  );
  // Director consents stay. Application-level consents are collected again after the details change.
  await sql("delete from consents where application_id = $1 and kind <> 'director_consent'", [id]);
  await sql("delete from mandates where application_id = $1", [id]);
}

export async function addDirector(input: {
  customerId: string;
  applicationId: string;
  fullName: string;
  surname: string;
  idNumber: string;
  email: string;
  mobile: string;
  residential: string;
  postal: string;
}): Promise<string> {
  const personId = randomUUID();
  await sql(
    `insert into people (id, customer_id, full_name, surname, id_ciphertext, id_hint, email, mobile, residential_address, postal_address, synthetic)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,true)`,
    [
      personId,
      input.customerId,
      input.fullName,
      input.surname,
      await encryptField(input.idNumber),
      maskId(input.idNumber),
      input.email,
      input.mobile,
      input.residential,
      input.postal,
    ],
  );
  await sql(
    `insert into application_people (application_id, person_id, role) values ($1, $2, 'director')`,
    [input.applicationId, personId],
  );
  const token = randomUUID();
  await sql(
    `insert into invitations (id, application_id, person_id, token_hash, expires_at)
     values ($1, $2, $3, $4, now() + interval '7 days')`,
    [randomUUID(), input.applicationId, personId, contentHash(token)],
  );
  await sql(
    `insert into person_kyc (id, person_id, status, provider, reference) values ($1, $2, 'not_started', 'sample-kyc', $3)`,
    [randomUUID(), personId, `pending-${personId.slice(0, 8)}`],
  );
  return token;
}

export async function listDirectors(applicationId: string) {
  return sql<{ id: string; full_name: string; surname: string; id_hint: string; email: string; mobile: string }>(
    `select p.id, p.full_name, p.surname, p.id_hint, p.email, p.mobile
     from application_people ap join people p on p.id = ap.person_id
     where ap.application_id = $1 and ap.role = 'director'`,
    [applicationId],
  );
}

export async function invitationByToken(token: string) {
  return sqlOne<{ id: string; application_id: string; person_id: string; expires_at: string; completed_at: string | null }>(
    "select id, application_id, person_id, expires_at, completed_at from invitations where token_hash = $1",
    [contentHash(token)],
  );
}

export async function completeInviteKyc(token: string, idNumber: string, pep: boolean): Promise<"ok" | "invalid" | "failed"> {
  const invite = await invitationByToken(token);
  if (!invite || invite.completed_at || new Date(invite.expires_at).getTime() < Date.now()) return "invalid";
  const person = await sqlOne<{ full_name: string; surname: string }>("select full_name, surname from people where id = $1", [invite.person_id]);
  if (!person) return "invalid";
  const subject = {
    fullName: `${person.full_name} ${person.surname}`,
    idKind: "sa_id" as const,
    idNumber,
  };
  const result = await getKycProvider().verify(subject);
  const liveness = await getKycProvider().startLiveness(subject);
  const status = result.status === "failed" || liveness.status === "failed" ? "failed" : "submitted";
  await sql(
    `update person_kyc set status = $2, reference = $3, liveness_status = $4, updated_at = now() where person_id = $1`,
    [invite.person_id, pep && status !== "failed" ? "submitted" : status, result.reference, liveness.status],
  );
  if (status === "failed") return "failed";
  await sql("update invitations set completed_at = now() where id = $1", [invite.id]);
  return "ok";
}

export async function recordConsent(applicationId: string, signer: string, kind: string, version: string, body: string) {
  await sql(
    `insert into consents (id, application_id, kind, signer, document_version, content_hash) values ($1,$2,$3,$4,$5,$6)`,
    [randomUUID(), applicationId, kind, signer, version, contentHash(body)],
  );
}

export async function recordMandate(applicationId: string, signer: string) {
  const body = `mandate:${applicationId}:v1`;
  await sql(
    `insert into mandates (id, application_id, filing_types, signer, document_version, content_hash)
     values ($1,$2,$3,$4,'v1',$5)`,
    [randomUUID(), applicationId, "name_reservation,incorporation,initial_beneficial_ownership", signer, contentHash(body)],
  );
}

export async function checkoutBlocker(applicationId: string): Promise<string | null> {
  const directors = await listDirectors(applicationId);
  if (directors.length === 0) return "Add at least one director before payment.";
  for (const director of directors) {
    const kyc = await sqlOne<{ status: string }>("select status from person_kyc where person_id = $1", [director.id]);
    if (kyc?.status !== "verified") return "Each director must complete their own identity check before payment.";
    const consent = await sqlOne<{ id: string }>(
      "select id from consents where application_id = $1 and signer = $2 and kind = 'director_consent'",
      [applicationId, director.id],
    );
    if (!consent) return "Each director must consent before payment.";
  }
  const mandate = await sqlOne<{ id: string }>("select id from mandates where application_id = $1", [applicationId]);
  if (!mandate) return "Record the filing mandate before payment.";
  const holding = await sqlOne<{ id: string }>(
    "select id from shareholdings where application_id = $1 and length(trim(holder_name)) > 1",
    [applicationId],
  );
  if (!holding) return "Record the shareholder before payment.";
  const owner = await sqlOne<{ id: string }>(
    "select id from beneficial_owners where application_id = $1 and length(trim(full_name)) > 1",
    [applicationId],
  );
  if (!owner) return "Record the beneficial owner before payment.";
  return null;
}

export async function checkoutApplication(
  customerId: string,
  application: Application,
  tier: "base" | "plus" | null,
  domain: boolean,
  emailUsers: number,
) {
  const totals = checkoutTotal({
    withName: application.with_name,
    tier,
    emailUsers,
    domain,
  });
  const orderId = randomUUID();
  const snapshot = {
    ...totals,
    includesInitialBo: offer.registrationIncludesInitialBo,
    capturedAt: new Date().toISOString(),
  };
  await sql(
    `insert into orders (id, customer_id, application_id, kind, status, with_name, amount_cents, fee_lines, payload, price_snapshot, subscription_tier, product_code)
     values ($1,$2,$3,'registration','awaiting_payment',$4,$5,$6::jsonb,$7::jsonb,$8::jsonb,$9,'registration')`,
    [
      orderId,
      customerId,
      application.id,
      application.with_name,
      totals.totalZar * 100,
      JSON.stringify(totals.lines),
      JSON.stringify({ applicationId: application.id, tier, domain, emailUsers }),
      JSON.stringify(snapshot),
      tier,
    ],
  );
  await sql(
    "update registration_applications set subscription_tier = $3, updated_at = now() where id = $1 and customer_id = $2",
    [application.id, customerId, tier],
  );
  for (const line of totals.lines) {
    await sql(
      `insert into order_lines (id, order_id, code, label, amount_cents) values ($1,$2,$3,$4,$5)`,
      [randomUUID(), orderId, line.id, line.label, line.amountZar * 100],
    );
  }
  const provider = getPaymentProvider();
  const customer = await sqlOne<{ email: string }>("select email from customers where id = $1", [customerId]);
  const reference = provider.name === "paystack"
    ? `ord${orderId.replace(/-/g, "")}`
    : `SAMPLE-${orderId.replace(/-/g, "").slice(0, 12).toUpperCase()}`;
  const checkout = provider.name === "paystack"
    ? { reference, redirectPath: `/start/pay/${orderId}`, authorizationUrl: "", accessCode: "" }
    : await provider.createCheckout({
        orderId,
        amountCents: totals.totalZar * 100,
        currency: "ZAR",
        returnPath: `/app/orders/${orderId}`,
        reference,
      });
  await sql(
    `insert into payments (id, order_id, provider, provider_reference, status, amount_cents, customer_email) values ($1,$2,$3,$4,'pending',$5,$6)`,
    [randomUUID(), orderId, provider.name, checkout.reference, totals.totalZar * 100, customer?.email ?? ""],
  );
  await sql("update registration_applications set status = 'awaiting_payment', updated_at = now() where id = $1", [application.id]);
  await addEvent(orderId, "awaiting_payment", "Checkout created. Payment is not verified yet.");
  await audit(orderId, customerId, "checkout_created", "Price snapshot stored. Nothing filed with CIPC.");
  return orderId;
}

export async function markPaidAndQueue(orderId: string, customerId: string): Promise<boolean> {
  const order = await sqlOne<{ id: string; customer_id: string; amount_cents: number; application_id: string; status: string; payload: unknown; subscription_tier: string | null }>(
    "select id, customer_id, amount_cents, application_id, status, payload, subscription_tier from orders where id = $1",
    [orderId],
  );
  if (!order || order.customer_id !== customerId) return false;
  const payment = await sqlOne<{ id: string; provider_reference: string; status: string }>(
    "select id, provider_reference, status from payments where order_id = $1 order by created_at desc limit 1",
    [orderId],
  );
  if (!payment) return false;
  if (payment.status === "paid" || order.status !== "awaiting_payment") {
    return payment.status === "paid" || order.status !== "awaiting_payment";
  }
  const verified = await getPaymentProvider().verify(payment.provider_reference, order.amount_cents);
  if (verified.status !== "paid") return false;
  const claimed = await sqlOne<{ id: string }>(
    `update payments set status = 'paid', raw_event_key = $2, authorization_code = $3, customer_email = coalesce(nullif($4, ''), customer_email), updated_at = now()
     where id = $1 and status = 'pending' returning id`,
    [payment.id, verified.eventKey, verified.authorizationCode ?? "", verified.customerEmail ?? ""],
  );
  if (!claimed) return true;
  await sql("update orders set status = 'kyc_review', updated_at = now() where id = $1 and status = 'awaiting_payment'", [orderId]);
  if (order.application_id) {
    await sql("update registration_applications set status = 'kyc_review', updated_at = now() where id = $1", [order.application_id]);
  }
  await addEvent(orderId, "paid", "Payment verified");
  await addEvent(orderId, "kyc_review", "Waiting for KYC review before filing");
  await audit(orderId, "system", "payment_verified", verified.reference);

  const companyId = randomUUID();
  await sql(
    `insert into companies (id, customer_id, legal_name, status, sample) values ($1,$2,$3,'pending_registration',false)`,
    [companyId, customerId, "Pending registration"],
  );
  await sql("update orders set company_id = $2 where id = $1", [orderId, companyId]);
  const tasks = [
    ["name_reservation", "ready"],
    ["incorporation", "blocked"],
    ["initial_beneficial_ownership", "scheduled"],
    ["sars_income_tax_number", "scheduled"],
  ] as const;
  for (const [kind, status] of tasks) {
    await sql(
      `insert into compliance_tasks (id, company_id, order_id, kind, status, due_on, product_code, sla_due_at) values ($1,$2,$3,$4,$5, current_date + 10, $6, now() + interval '2 days')`,
      [randomUUID(), companyId, orderId, kind, status, productForTask(kind)?.code ?? "registration"],
    );
  }
  const payload = typeof order.payload === "string" ? JSON.parse(order.payload) as { tier?: string; domain?: boolean; emailUsers?: number } : (order.payload ?? {}) as { tier?: string; domain?: boolean; emailUsers?: number };
  const tier = order.subscription_tier === "plus" || order.subscription_tier === "base" ? order.subscription_tier : payload.tier === "plus" || payload.tier === "base" ? payload.tier : null;
  if (tier) {
    await sql(
      `insert into subscriptions (id, customer_id, company_id, status, price_cents, tier, entitlements, product_code)
       values ($1,$2,$3,'active',$4,$5,$6::jsonb,$7)`,
      [randomUUID(), customerId, companyId, pricing.tiers[tier as SubscriptionTier].annualZar * 100, tier, JSON.stringify(entitlementsFor(tier as SubscriptionTier)), productForTier(tier as SubscriptionTier).code],
    );
    if (tier === "plus") {
      await sql(
        `insert into compliance_tasks (id, company_id, order_id, kind, status, due_on, product_code, sla_due_at) values ($1,$2,$3,'csd','awaiting_customer_data', current_date + 30, 'compliance-plus', now() + interval '2 days')`,
        [randomUUID(), companyId, orderId],
      );
    }
  }
  if (payload.domain || (payload.emailUsers ?? 0) > 0) {
    const application = order.application_id
      ? await sqlOne<{ names: unknown }>("select names from registration_applications where id = $1", [order.application_id])
      : null;
    const names = Array.isArray(application?.names) ? application.names.map(String) : [];
    const slug = (names[0] || "company").toLowerCase().replace(/[^a-z0-9]+/g, "") || "company";
    const domainId = randomUUID();
    await sql(
      `insert into domains (id, customer_id, company_id, domain_name, status, registrant_name)
       values ($1,$2,$3,$4,'requested',$5)`,
      [domainId, customerId, companyId, `${slug}.co.za`, names[0] || "Pending registration"],
    );
    if ((payload.emailUsers ?? 0) > 0) {
      await sql(
        `insert into mailboxes (id, domain_id, local_part, display_name, status) values ($1,$2,'hello',$3,'requested')`,
        [randomUUID(), domainId, names[0] || "Pending registration"],
      );
    }
  }
  return true;
}

export async function transitionOrder(orderId: string, to: string, actor: string, reason: string): Promise<string | null> {
  const order = await sqlOne<{ status: string; with_name: boolean; application_id: string | null }>(
    "select status, with_name, application_id from orders where id = $1",
    [orderId],
  );
  if (!order) return "Order not found";
  if (!canTransitionRegistration(order.status, to, order.with_name)) {
    return `Cannot move from ${order.status} to ${to}`;
  }
  await sql(
    "update orders set status = $2, exception_reason = $3, updated_at = now() where id = $1",
    [orderId, to, reason],
  );
  if (order.application_id) {
    await sql("update registration_applications set status = $2, updated_at = now() where id = $1", [order.application_id, to]);
  }
  await addEvent(orderId, to, reason || `Status changed to ${to}`);
  await audit(orderId, actor, "status_change", `${order.status} -> ${to}`);
  return null;
}
