import { randomUUID } from "node:crypto";
import { checkoutTotal } from "@/config/pricing";
import { site } from "@/config/site";
import { decryptField, encryptField } from "./crypto-fields";
import { sql, sqlOne } from "./db";
import { getKycProvider } from "./kyc/sample";
import { getPaymentProvider } from "./payments/sample";

export type Director = {
  fullName: string;
  idKind: "sa_id" | "passport";
  idNumber: string;
  email: string;
  mobile: string;
  address: string;
};

export type Shareholder = {
  fullName: string;
  sharePercent: number;
};

export type Draft = {
  id: string;
  customer_id: string;
  step: string;
  with_name: boolean;
  names: string[];
  business_activity: string;
  directors: Director[];
  shareholders: Shareholder[];
  registered_address: string;
  contact_email: string;
  contact_mobile: string;
  contact_verified: boolean;
  add_compliance: boolean;
  email_users: number;
  add_domain: boolean;
  domain_name: string;
  accepted_terms: boolean;
  marketing_opt_in: boolean;
};

function parseJson<T>(value: unknown, fallback: T): T {
  if (Array.isArray(value) || (value && typeof value === "object")) return value as T;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function looksEncrypted(value: string): boolean {
  return value.split(".").length === 3;
}

async function revealDirectors(directors: Director[]): Promise<Director[]> {
  const revealed: Director[] = [];
  for (const director of directors) {
    if (!director.idNumber || !looksEncrypted(director.idNumber)) {
      revealed.push(director);
      continue;
    }
    try {
      revealed.push({ ...director, idNumber: await decryptField(director.idNumber) });
    } catch {
      revealed.push({ ...director, idNumber: "" });
    }
  }
  return revealed;
}

async function protectDirectors(directors: Director[]): Promise<Director[]> {
  const protectedDirectors: Director[] = [];
  for (const director of directors) {
    const idNumber = director.idNumber && !looksEncrypted(director.idNumber)
      ? await encryptField(director.idNumber)
      : director.idNumber;
    protectedDirectors.push({ ...director, idNumber });
  }
  return protectedDirectors;
}

export async function getOrCreateDraft(customerId: string): Promise<Draft> {
  const existing = await sqlOne<Draft & { names: unknown; directors: unknown; shareholders: unknown }>(
    "select * from checkout_drafts where customer_id = $1 order by updated_at desc limit 1",
    [customerId],
  );
  if (existing) {
    const stored = parseJson<Director[]>(existing.directors, []);
    const directors = await revealDirectors(stored);
    if (stored.some((director) => director.idNumber && !looksEncrypted(director.idNumber))) {
      await sql("update checkout_drafts set directors = $2::jsonb, updated_at = now() where id = $1", [
        existing.id,
        JSON.stringify(await protectDirectors(directors)),
      ]);
    }
    return {
      ...existing,
      names: parseJson<string[]>(existing.names, []),
      directors,
      shareholders: parseJson<Shareholder[]>(existing.shareholders, []),
    };
  }
  const id = randomUUID();
  await sql("insert into checkout_drafts (id, customer_id) values ($1, $2)", [id, customerId]);
  return getOrCreateDraft(customerId);
}

export async function saveDraft(id: string, patch: Record<string, unknown>): Promise<void> {
  const keys = Object.keys(patch);
  if (keys.length === 0) return;
  const sets = keys.map((key, index) => `${key} = $${index + 2}`);
  const values = [];
  for (const key of keys) {
    const value = patch[key];
    if (key === "directors" && Array.isArray(value)) {
      values.push(JSON.stringify(await protectDirectors(value as Director[])));
      continue;
    }
    if (value !== null && typeof value === "object") values.push(JSON.stringify(value));
    else values.push(value);
  }
  await sql(
    `update checkout_drafts set ${sets.join(", ")}, updated_at = now() where id = $1`,
    [id, ...values],
  );
}

export function draftTotal(draft: Draft) {
  return checkoutTotal({
    withName: draft.with_name,
    tier: draft.add_compliance ? "base" : null,
    emailUsers: draft.email_users,
    domain: draft.add_domain,
  });
}

export async function createPaidOrder(customerId: string, draft: Draft): Promise<string> {
  const totals = draftTotal(draft);
  const orderId = randomUUID();
  const companyId = randomUUID();
  const legalName = draft.with_name ? draft.names[0] || "Name to be confirmed" : "Company without a reserved name";

  await sql(
    `insert into companies (id, customer_id, legal_name, status, sample)
     values ($1, $2, $3, 'pending_registration', false)`,
    [companyId, customerId, legalName],
  );

  await sql(
    `insert into orders (id, customer_id, company_id, kind, status, with_name, amount_cents, fee_lines, payload)
     values ($1, $2, $3, 'registration', 'awaiting_payment', $4, $5, $6::jsonb, $7::jsonb)`,
    [
      orderId,
      customerId,
      companyId,
      draft.with_name,
      totals.totalZar * 100,
      JSON.stringify(totals.lines),
      JSON.stringify({
        proposedNames: draft.names,
        businessActivity: draft.business_activity,
        directors: draft.directors.map((d) => ({
          fullName: d.fullName,
          idKind: d.idKind,
          idHint: d.idNumber.slice(-4),
          email: d.email,
          mobile: d.mobile,
          address: d.address,
        })),
        shareholders: draft.shareholders,
        registeredAddress: draft.registered_address,
        contactEmail: draft.contact_email,
        contactMobile: draft.contact_mobile,
        addCompliance: draft.add_compliance,
        emailUsers: draft.email_users,
        addDomain: draft.add_domain,
        domainName: draft.domain_name,
        marketingOptIn: draft.marketing_opt_in,
      }),
    ],
  );

  const provider = getPaymentProvider();
  const checkout = await provider.createCheckout({
    orderId,
    amountCents: totals.totalZar * 100,
    currency: "ZAR",
    returnPath: `/start/confirmation/${orderId}`,
  });
  await sql(
    `insert into payments (id, order_id, provider, provider_reference, status, amount_cents)
     values ($1, $2, $3, $4, 'pending', $5)`,
    [randomUUID(), orderId, provider.name, checkout.reference, totals.totalZar * 100],
  );
  await addEvent(orderId, "awaiting_payment", "Order created. Payment is not verified yet.");
  await audit(orderId, customerId, "order_created", "Checkout created a pending payment. Nothing was filed with CIPC.");

  const kyc = getKycProvider();
  for (const director of draft.directors) {
    const result = await kyc.verify({
      fullName: director.fullName,
      idKind: director.idKind,
      idNumber: director.idNumber,
    });
    await sql(
      `insert into kyc_checks (id, order_id, subject_name, id_kind, id_hint, status, provider, reference)
       values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        randomUUID(),
        orderId,
        director.fullName,
        director.idKind,
        director.idNumber.slice(-4),
        result.status,
        result.provider,
        result.reference,
      ],
    );
  }

  return orderId;
}

export async function verifySamplePayment(orderId: string, customerId: string): Promise<"paid" | "pending" | "missing"> {
  const order = await sqlOne<{ id: string; customer_id: string; amount_cents: number; status: string; company_id: string; payload: unknown }>(
    "select id, customer_id, amount_cents, status, company_id, payload from orders where id = $1",
    [orderId],
  );
  if (!order || order.customer_id !== customerId) return "missing";
  const payment = await sqlOne<{ id: string; provider_reference: string; status: string }>(
    "select id, provider_reference, status from payments where order_id = $1 order by created_at desc limit 1",
    [orderId],
  );
  if (!payment) return "missing";
  if (payment.status === "paid" || order.status !== "awaiting_payment") return "paid";

  const provider = getPaymentProvider();
  const result = await provider.verify(payment.provider_reference, order.amount_cents);
  if (result.status !== "paid") return "pending";

  const inserted = await sqlOne<{ id: string }>(
    `update payments set status = 'paid', raw_event_key = $2, updated_at = now()
     where id = $1 and status = 'pending' and (raw_event_key is null or raw_event_key = $2)
     returning id`,
    [payment.id, result.eventKey],
  );
  if (!inserted && payment.status !== "paid") {
    const again = await sqlOne<{ status: string }>("select status from payments where id = $1", [payment.id]);
    if (again?.status !== "paid") return "pending";
  }

  await sql("update orders set status = 'queued', updated_at = now() where id = $1 and status = 'awaiting_payment'", [orderId]);
  await addEvent(orderId, "paid", "Sample payment verified by the server");
  await addEvent(orderId, "queued", "Queued for manual filing. No government portal is contacted automatically.");
  await audit(orderId, "system", "payment_verified", `Sample provider reference ${result.reference}`);

  const payload = parseJson<{ addCompliance?: boolean; emailUsers?: number; addDomain?: boolean; domainName?: string }>(
    order.payload,
    {},
  );
  if (payload.addCompliance && order.company_id) {
    await seedCompliance(order.company_id);
  }
  if ((payload.emailUsers ?? 0) > 0 || payload.addDomain) {
    await sql(
      `insert into email_orders (id, customer_id, order_id, domain_name, mailbox_count, status, dns_notes, sample)
       values ($1, $2, $3, $4, $5, 'queued', $6, false)`,
      [
        randomUUID(),
        customerId,
        orderId,
        payload.domainName || "example.co.za",
        payload.emailUsers ?? 0,
        "Sample DNS records will appear after an operator marks the mailbox ready. No registrar API is called in v1.",
      ],
    );
  }
  return "paid";
}

async function seedCompliance(companyId: string): Promise<void> {
  const existing = await sqlOne<{ id: string }>("select id from compliance_items where company_id = $1 limit 1", [companyId]);
  if (existing) return;
  const due = new Date();
  due.setFullYear(due.getFullYear() + 1);
  const dueOn = due.toISOString().slice(0, 10);
  const items = [
    ["annual_return", "CIPC annual return"],
    ["beneficial_ownership", "Beneficial ownership filing"],
    ["bee", "B-BBEE preparation"],
    ["sars", "SARS income tax number check"],
  ] as const;
  for (const [kind, title] of items) {
    await sql(
      `insert into compliance_items (id, company_id, kind, title, due_on, status, notes, sample)
       values ($1, $2, $3, $4, $5, 'upcoming', $6, false)`,
      [randomUUID(), companyId, kind, title, dueOn, "Draft date until the incorporation anniversary is confirmed."],
    );
  }
}

export async function addEvent(orderId: string, status: string, label: string): Promise<void> {
  await sql("insert into order_events (id, order_id, status, label) values ($1, $2, $3, $4)", [
    randomUUID(),
    orderId,
    status,
    label,
  ]);
}

export async function audit(orderId: string, actor: string, action: string, detail: string): Promise<void> {
  await sql("insert into audit_events (id, order_id, actor_sub, action, detail) values ($1, $2, $3, $4, $5)", [
    randomUUID(),
    orderId,
    actor,
    action,
    detail,
  ]);
}

export function namesFromForm(form: FormData): string[] {
  const names: string[] = [];
  for (let i = 1; i <= site.nameOptionLimit; i += 1) {
    const value = String(form.get(`name${i}`) ?? "").trim();
    if (value) names.push(value.slice(0, 120));
  }
  return names;
}
