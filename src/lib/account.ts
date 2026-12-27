import { randomUUID } from "node:crypto";
import { pricing } from "@/config/pricing";
import type { Viewer } from "./auth";
import { sql, sqlOne } from "./db";

export type Customer = {
  id: string;
  owner_sub: string;
  stage: string;
  email: string;
  display_name: string;
};

type Person = Extract<Viewer, { verified: true }>;

export async function ensureCustomer(viewer: Person): Promise<Customer> {
  const existing = await sqlOne<Customer>(
    "select id, owner_sub, stage, email, display_name from customers where owner_sub = $1 and stage = $2",
    [viewer.sub, viewer.stage],
  );
  if (existing) return existing;
  const id = randomUUID();
  await sql(
    "insert into customers (id, owner_sub, stage, email, display_name) values ($1, $2, $3, $4, $5)",
    [id, viewer.sub, viewer.stage, viewer.email, viewer.name],
  );
  await seedSampleWorkspace(id);
  return {
    id,
    owner_sub: viewer.sub,
    stage: viewer.stage,
    email: viewer.email,
    display_name: viewer.name,
  };
}

async function seedSampleWorkspace(customerId: string): Promise<void> {
  const companyId = randomUUID();
  await sql(
    `insert into companies (id, customer_id, legal_name, registration_number, incorporated_on, status, sample)
     values ($1, $2, $3, $4, $5, $6, true)`,
    [companyId, customerId, "Sample Trading (Pty) Ltd", "2024/123456/07", "2024-03-15", "registered"],
  );
  const items: [string, string, string, string][] = [
    ["annual_return", "CIPC annual return", "2027-03-15", "Deadline rule is a draft: confirm the filing window against current CIPC guidance."],
    ["beneficial_ownership", "Beneficial ownership filing", "2027-03-15", "Draft date. Confirm the current beneficial ownership filing rule before relying on this reminder."],
    ["bee", "B-BBEE affidavit or certificate renewal", "2027-03-15", "Draft reminder. An affidavit still needs a commissioner of oaths where that route is used."],
    ["sars", "SARS income tax number on file", "2027-01-31", "Draft check. Income tax registration follows CIPC registration; confirm the number is on the company record."],
    ["csd", "CSD details review", "2027-06-15", "Only relevant if the company supplies an organ of state. Draft date."],
  ];
  for (const [kind, title, due, notes] of items) {
    await sql(
      `insert into compliance_items (id, company_id, kind, title, due_on, status, notes, sample)
       values ($1, $2, $3, $4, $5, $6, $7, true)`,
      [randomUUID(), companyId, kind, title, due, "upcoming", notes],
    );
  }
  await sql(
    `insert into reminder_preferences (customer_id, email_reminders, whatsapp_reminders) values ($1, true, false)`,
    [customerId],
  );
  await sql(
    `insert into compliance_tasks (id, company_id, kind, status, due_on, customer_note, product_code)
     values ($1, $2, 'csd', 'awaiting_customer_data', '2027-06-15', 'Sample CSD task. The customer completes CSD. Staff do not submit it.', 'compliance-base')`,
    [randomUUID(), companyId],
  );
  await sql(
    `insert into subscriptions (id, customer_id, company_id, status, price_cents, tier, entitlements, product_code) values ($1, $2, $3, 'active', $4, 'base', $5::jsonb, 'compliance-base')`,
    [randomUUID(), customerId, companyId, pricing.tiers.base.annualZar * 100, JSON.stringify(pricing.tiers.base.entitlements)],
  );
}

export async function ensureOperatorSamples(): Promise<void> {
  const existing = await sqlOne<{ id: string }>(
    "select id from orders where sample = true and kind = 'registration' and payload->>'queue' = 'operator-sample' limit 1",
  );
  if (existing) return;

  const customerId = randomUUID();
  await sql(
    `insert into customers (id, owner_sub, stage, email, display_name)
     values ($1, $2, 'production', $3, $4)`,
    [customerId, "sample:operator-queue", "sample.customer@example.com", "Sample Customer"],
  );

  const samples = [
    {
      status: "ready_for_filing",
      name: "Karoo Fibre Works",
      activity: "Fibre installation",
    },
    {
      status: "kyc_review",
      name: "Mokoena Bookkeeping",
      activity: "Bookkeeping services",
    },
  ];

  for (const sample of samples) {
    const orderId = randomUUID();
    await sql(
      `insert into orders (id, customer_id, kind, status, with_name, amount_cents, fee_lines, payload, sample, claimed_by)
       values ($1, $2, 'registration', $3, true, $7, $4::jsonb, $5::jsonb, true, $6)`,
      [
        orderId,
        customerId,
        sample.status,
        JSON.stringify([
          { label: "CIPC fee", amountZar: pricing.registration.cipcNamedZar, kind: "government" },
          { label: "Service fee", amountZar: pricing.registration.serviceFeeNamedZar, kind: "service" },
        ]),
        JSON.stringify({
          queue: "operator-sample",
          proposedNames: [sample.name, `${sample.name} Holdings`],
          businessActivity: sample.activity,
          directors: [{ fullName: "Sample Director", idKind: "sa_id", idHint: "•••• 0000" }],
          note: "Sample submission for the operator queue. Not a real customer.",
        }),
        sample.status === "kyc_review" ? "sample:operator" : null,
        pricing.registration.totalZar * 100,
      ],
    );
    await sql(
      `insert into order_events (id, order_id, status, label) values ($1, $2, $3, $4)`,
      [randomUUID(), orderId, "paid", "Sample payment recorded"],
    );
    await sql(
      `insert into order_events (id, order_id, status, label) values ($1, $2, $3, $4)`,
      [randomUUID(), orderId, sample.status, sample.status === "kyc_review" ? "Waiting for KYC review" : "Ready for manual filing"],
    );
    await sql(
      `insert into audit_events (id, order_id, actor_sub, action, detail) values ($1, $2, $3, $4, $5)`,
      [randomUUID(), orderId, "system", "sample_seed", "Seeded sample queue item. No government portal was contacted."],
    );
  }
}
