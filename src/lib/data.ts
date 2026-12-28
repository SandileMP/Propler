import { randomUUID } from "node:crypto";
import { deleteItem, getItem, nowIso, putItem, queryItems, type Item } from "./store";

export type Row = Record<string, unknown> & { id: string };

function stamp(value?: unknown): string {
  return typeof value === "string" && value ? value : nowIso();
}

async function save(item: Item): Promise<void> {
  await putItem(item);
}

export async function getCustomer(id: string): Promise<Row | null> {
  return (await getItem(`CUSTOMER#${id}`, "PROFILE")) as unknown as Row | null;
}

export async function getCustomerByOwner(sub: string, stage: string): Promise<Row | null> {
  const rows = await queryItems({ pk: `OWNER#${sub}#${stage}`, index: "gsi1", limit: 1 });
  return (rows[0] as unknown as Row | undefined) ?? null;
}

export async function getCustomerByEmail(email: string): Promise<Row | null> {
  const rows = await queryItems({ pk: `EMAIL#${email.trim().toLowerCase()}`, index: "gsi2", limit: 1 });
  return (rows[0] as unknown as Row | undefined) ?? null;
}

export async function listCustomers(limit = 100): Promise<Row[]> {
  return (await queryItems({ pk: "LIST#CUSTOMERS", index: "gsi3", reverse: true, limit })) as unknown as Row[];
}

export async function putCustomer(row: Row): Promise<void> {
  const created = stamp(row.created_at);
  const email = String(row.email ?? "").trim().toLowerCase();
  await save({
    ...row,
    pk: `CUSTOMER#${row.id}`,
    sk: "PROFILE",
    entity: "customer",
    created_at: created,
    gsi1pk: `OWNER#${row.owner_sub}#${row.stage}`,
    gsi1sk: "CUSTOMER",
    gsi2pk: email ? `EMAIL#${email}` : undefined,
    gsi2sk: `CUSTOMER#${row.id}`,
    gsi3pk: "LIST#CUSTOMERS",
    gsi3sk: `${created}#${row.id}`,
  });
}

export async function getOrder(id: string): Promise<Row | null> {
  return (await getItem(`ORDER#${id}`, "META")) as unknown as Row | null;
}

export async function putOrder(row: Row): Promise<void> {
  const created = stamp(row.created_at);
  const status = String(row.status ?? "");
  await save({
    ...row,
    pk: `ORDER#${row.id}`,
    sk: "META",
    entity: "order",
    created_at: created,
    updated_at: nowIso(),
    gsi1pk: `CUSTOMER#${row.customer_id}`,
    gsi1sk: `ORDER#${created}#${row.id}`,
    gsi2pk: `STATUS#${status}`,
    gsi2sk: `${created}#${row.id}`,
    gsi3pk: "LIST#ORDERS",
    gsi3sk: `${created}#${row.id}`,
  });
}

export async function listOrdersByCustomer(customerId: string): Promise<Row[]> {
  return (await queryItems({ pk: `CUSTOMER#${customerId}`, skPrefix: "ORDER#", index: "gsi1", reverse: true })) as unknown as Row[];
}

export async function listOrders(limit = 50): Promise<Row[]> {
  return (await queryItems({ pk: "LIST#ORDERS", index: "gsi3", reverse: true, limit })) as unknown as Row[];
}

export async function getPayment(id: string): Promise<Row | null> {
  return (await getItem(`PAYMENT#${id}`, "META")) as unknown as Row | null;
}

export async function putPayment(row: Row): Promise<void> {
  const created = stamp(row.created_at);
  await save({
    ...row,
    pk: `PAYMENT#${row.id}`,
    sk: "META",
    entity: "payment",
    created_at: created,
    updated_at: nowIso(),
    gsi1pk: `ORDER#${row.order_id}`,
    gsi1sk: `PAYMENT#${created}#${row.id}`,
    gsi2pk: `PAYREF#${row.provider_reference}`,
    gsi2sk: "PAYMENT",
    gsi3pk: "LIST#PAYMENTS",
    gsi3sk: `${created}#${row.id}`,
  });
}

export async function latestPayment(orderId: string): Promise<Row | null> {
  const rows = await queryItems({ pk: `ORDER#${orderId}`, skPrefix: "PAYMENT#", index: "gsi1", reverse: true, limit: 1 });
  return (rows[0] as unknown as Row | undefined) ?? null;
}

export async function paymentByReference(reference: string): Promise<Row | null> {
  const rows = await queryItems({ pk: `PAYREF#${reference}`, index: "gsi2", limit: 1 });
  return (rows[0] as unknown as Row | undefined) ?? null;
}

export async function listPayments(limit = 100): Promise<Row[]> {
  return (await queryItems({ pk: "LIST#PAYMENTS", index: "gsi3", reverse: true, limit })) as unknown as Row[];
}

export async function claimPaymentPaid(id: string, patch: Record<string, unknown>): Promise<boolean> {
  const current = await getPayment(id);
  if (!current || current.status !== "pending") return false;
  const next = { ...current, ...patch, status: "paid", updated_at: nowIso() } as unknown as Item;
  return putItem(next, { expect: { status: "pending" } });
}

export async function getCompany(id: string): Promise<Row | null> {
  return (await getItem(`COMPANY#${id}`, "META")) as unknown as Row | null;
}

export async function putCompany(row: Row): Promise<void> {
  const created = stamp(row.created_at);
  await save({
    ...row,
    pk: `COMPANY#${row.id}`,
    sk: "META",
    entity: "company",
    created_at: created,
    gsi1pk: `CUSTOMER#${row.customer_id}`,
    gsi1sk: `COMPANY#${created}#${row.id}`,
    gsi3pk: "LIST#COMPANIES",
    gsi3sk: `${created}#${row.id}`,
  });
}

export async function listCompaniesByCustomer(customerId: string): Promise<Row[]> {
  return (await queryItems({ pk: `CUSTOMER#${customerId}`, skPrefix: "COMPANY#", index: "gsi1", reverse: true })) as unknown as Row[];
}

export async function listCompanies(): Promise<Row[]> {
  return (await queryItems({ pk: "LIST#COMPANIES", index: "gsi3" })) as unknown as Row[];
}

export async function getApplication(id: string): Promise<Row | null> {
  return (await getItem(`APP#${id}`, "META")) as unknown as Row | null;
}

export async function putApplication(row: Row): Promise<void> {
  const created = stamp(row.created_at);
  const updated = nowIso();
  await save({
    ...row,
    pk: `APP#${row.id}`,
    sk: "META",
    entity: "application",
    created_at: created,
    updated_at: updated,
    gsi1pk: `CUSTOMER#${row.customer_id}`,
    gsi1sk: `APP#${updated}#${row.id}`,
  });
}

export async function getPerson(id: string): Promise<Row | null> {
  return (await getItem(`PERSON#${id}`, "META")) as unknown as Row | null;
}

export async function putPerson(row: Row): Promise<void> {
  await save({
    ...row,
    pk: `PERSON#${row.id}`,
    sk: "META",
    entity: "person",
    created_at: stamp(row.created_at),
    gsi1pk: `CUSTOMER#${row.customer_id}`,
    gsi1sk: `PERSON#${row.id}`,
  });
}

export async function putApplicationPerson(applicationId: string, personId: string, role: string): Promise<void> {
  await save({
    pk: `APP#${applicationId}`,
    sk: `PERSON#${role}#${personId}`,
    entity: "application_person",
    id: `${applicationId}:${personId}:${role}`,
    application_id: applicationId,
    person_id: personId,
    role,
  });
}

export async function listApplicationPeople(applicationId: string, role?: string): Promise<Row[]> {
  return (await queryItems({ pk: `APP#${applicationId}`, skPrefix: role ? `PERSON#${role}#` : "PERSON#" })) as unknown as Row[];
}

export async function getKyc(personId: string): Promise<Row | null> {
  return (await getItem(`PERSON#${personId}`, "KYC")) as unknown as Row | null;
}

export async function putKyc(row: Row & { person_id: string }): Promise<void> {
  const created = stamp(row.created_at);
  await save({
    ...row,
    pk: `PERSON#${row.person_id}`,
    sk: "KYC",
    entity: "kyc",
    id: String(row.id ?? row.person_id),
    created_at: created,
    updated_at: nowIso(),
    gsi3pk: "LIST#KYC",
    gsi3sk: `${created}#${row.person_id}`,
  });
}

export async function listKyc(): Promise<Row[]> {
  return (await queryItems({ pk: "LIST#KYC", index: "gsi3", reverse: true })) as unknown as Row[];
}

export async function putChild(parentPk: string, sk: string, row: Row): Promise<void> {
  await save({ ...row, pk: parentPk, sk, entity: String(row.entity ?? "child") });
}

export async function listChildren(parentPk: string, skPrefix: string): Promise<Row[]> {
  return (await queryItems({ pk: parentPk, skPrefix })) as unknown as Row[];
}

export async function deleteChildren(parentPk: string, skPrefix: string, keep?: (row: Row) => boolean): Promise<void> {
  const rows = await listChildren(parentPk, skPrefix);
  for (const row of rows) {
    if (keep?.(row)) continue;
    await deleteItem(parentPk, String(row.sk));
  }
}

export async function getInvitationByHash(tokenHash: string): Promise<Row | null> {
  const rows = await queryItems({ pk: `INVITE#${tokenHash}`, index: "gsi2", limit: 1 });
  return (rows[0] as unknown as Row | undefined) ?? null;
}

export async function putInvitation(row: Row): Promise<void> {
  await save({
    ...row,
    pk: `INVITE#${row.id}`,
    sk: "META",
    entity: "invitation",
    gsi2pk: `INVITE#${row.token_hash}`,
    gsi2sk: "INVITE",
  });
}

export async function getDraft(customerId: string): Promise<Row | null> {
  return (await getItem(`DRAFT#${customerId}`, "META")) as unknown as Row | null;
}

export async function getDraftById(id: string): Promise<Row | null> {
  const pointer = await getItem(`DRAFTID#${id}`, "META");
  const customerId = typeof pointer?.customer_id === "string" ? pointer.customer_id : "";
  return customerId ? getDraft(customerId) : null;
}

export async function putDraft(row: Row): Promise<void> {
  await save({
    ...row,
    pk: `DRAFT#${row.customer_id}`,
    sk: "META",
    entity: "draft",
    updated_at: nowIso(),
  });
  await save({
    pk: `DRAFTID#${row.id}`,
    sk: "META",
    entity: "draft_pointer",
    id: row.id,
    customer_id: row.customer_id,
  });
}

export async function getSubscription(id: string): Promise<Row | null> {
  return (await getItem(`SUB#${id}`, "META")) as unknown as Row | null;
}

export async function putSubscription(row: Row): Promise<void> {
  const created = stamp(row.created_at);
  const code = String(row.paystack_subscription_code ?? "");
  await save({
    ...row,
    pk: `SUB#${row.id}`,
    sk: "META",
    entity: "subscription",
    created_at: created,
    gsi1pk: `CUSTOMER#${row.customer_id}`,
    gsi1sk: `SUB#${created}#${row.id}`,
    gsi2pk: `COMPANY#${row.company_id}`,
    gsi2sk: `SUB#${created}#${row.id}`,
    gsi3pk: "LIST#SUBS",
    gsi3sk: `${created}#${row.id}`,
  });
  if (code) {
    await save({
      pk: `PAYSUB#${code}`,
      sk: "META",
      entity: "paystack_subscription_lookup",
      id: row.id,
      subscription_id: row.id,
    });
  }
}

export async function listSubscriptionsByCustomer(customerId: string): Promise<Row[]> {
  return (await queryItems({ pk: `CUSTOMER#${customerId}`, skPrefix: "SUB#", index: "gsi1", reverse: true })) as unknown as Row[];
}

export async function listSubscriptionsByCompany(companyId: string): Promise<Row[]> {
  return (await queryItems({ pk: `COMPANY#${companyId}`, skPrefix: "SUB#", index: "gsi2", reverse: true })) as unknown as Row[];
}

export async function subscriptionByPaystackCode(code: string): Promise<Row | null> {
  if (!code) return null;
  const lookup = await getItem(`PAYSUB#${code}`, "META");
  const id = typeof lookup?.subscription_id === "string" ? lookup.subscription_id : "";
  return id ? getSubscription(id) : null;
}

export async function listSubscriptions(limit = 100): Promise<Row[]> {
  return (await queryItems({ pk: "LIST#SUBS", index: "gsi3", reverse: true, limit })) as unknown as Row[];
}

export async function getTask(id: string): Promise<Row | null> {
  return (await getItem(`TASK#${id}`, "META")) as unknown as Row | null;
}

export async function putTask(row: Row): Promise<void> {
  const created = stamp(row.created_at);
  const due = String(row.due_on ?? "9999-12-31");
  await save({
    ...row,
    pk: `TASK#${row.id}`,
    sk: "META",
    entity: "task",
    created_at: created,
    updated_at: nowIso(),
    gsi1pk: `COMPANY#${row.company_id}`,
    gsi1sk: `TASK#${due}#${row.id}`,
    gsi2pk: `TASKSTATUS#${row.status}`,
    gsi2sk: `${due}#${row.id}`,
    gsi3pk: "LIST#TASKS",
    gsi3sk: `${due}#${row.id}`,
  });
}

export async function listTasksByCompany(companyId: string): Promise<Row[]> {
  return (await queryItems({ pk: `COMPANY#${companyId}`, skPrefix: "TASK#", index: "gsi1" })) as unknown as Row[];
}

export async function listTasks(limit = 200): Promise<Row[]> {
  return (await queryItems({ pk: "LIST#TASKS", index: "gsi3", limit })) as unknown as Row[];
}

export async function getDocument(id: string): Promise<Row | null> {
  return (await getItem(`DOC#${id}`, "META")) as unknown as Row | null;
}

export async function putDocument(row: Row): Promise<void> {
  const created = stamp(row.created_at);
  await save({
    ...row,
    pk: `DOC#${row.id}`,
    sk: "META",
    entity: "document",
    created_at: created,
    gsi1pk: `CUSTOMER#${row.customer_id}`,
    gsi1sk: `DOC#${created}#${row.id}`,
    gsi2pk: row.order_id ? `ORDER#${row.order_id}` : undefined,
    gsi2sk: row.order_id ? `DOC#${row.id}` : undefined,
  });
}

export async function listDocumentsByCustomer(customerId: string): Promise<Row[]> {
  return (await queryItems({ pk: `CUSTOMER#${customerId}`, skPrefix: "DOC#", index: "gsi1", reverse: true })) as unknown as Row[];
}

export async function listDocumentsByOrder(orderId: string): Promise<Row[]> {
  return (await queryItems({ pk: `ORDER#${orderId}`, skPrefix: "DOC#", index: "gsi2" })) as unknown as Row[];
}

export async function putDomain(row: Row): Promise<void> {
  const created = stamp(row.created_at);
  await save({
    ...row,
    pk: `DOMAIN#${row.id}`,
    sk: "META",
    entity: "domain",
    created_at: created,
    updated_at: nowIso(),
    gsi1pk: row.company_id ? `COMPANY#${row.company_id}` : undefined,
    gsi1sk: row.company_id ? `DOMAIN#${created}#${row.id}` : undefined,
    gsi2pk: `CUSTOMER#${row.customer_id}`,
    gsi2sk: `DOMAIN#${created}#${row.id}`,
    gsi3pk: "LIST#DOMAINS",
    gsi3sk: `${nowIso()}#${row.id}`,
  });
}

export async function getDomain(id: string): Promise<Row | null> {
  return (await getItem(`DOMAIN#${id}`, "META")) as unknown as Row | null;
}

export async function listDomains(): Promise<Row[]> {
  return (await queryItems({ pk: "LIST#DOMAINS", index: "gsi3", reverse: true })) as unknown as Row[];
}

export async function listDomainsByCompany(companyId: string, customerId: string): Promise<Row[]> {
  const rows = (await queryItems({ pk: `COMPANY#${companyId}`, skPrefix: "DOMAIN#", index: "gsi1", reverse: true })) as unknown as Row[];
  return rows.filter((row) => row.customer_id === customerId);
}

export async function putMailbox(row: Row): Promise<void> {
  await save({
    ...row,
    pk: `DOMAIN#${row.domain_id}`,
    sk: `MAILBOX#${row.id}`,
    entity: "mailbox",
  });
}

export async function claimPaystackEvent(eventKey: string, eventType: string, reference: string): Promise<boolean> {
  return putItem({
    pk: `PAYEVENT#${eventKey}`,
    sk: "META",
    entity: "paystack_event",
    id: eventKey,
    event_key: eventKey,
    event_type: eventType,
    reference,
    processed_at: nowIso(),
  }, { ifNotExists: true });
}

export async function deletePaystackEvent(eventKey: string): Promise<void> {
  await deleteItem(`PAYEVENT#${eventKey}`, "META");
}

export async function getPlan(code: string): Promise<Row | null> {
  return (await getItem(`PLAN#${code}`, "META")) as unknown as Row | null;
}

export async function putPlan(row: Row & { code: string }): Promise<void> {
  await save({ ...row, pk: `PLAN#${row.code}`, sk: "META", entity: "plan", id: row.code, updated_at: nowIso() });
}

export async function putPaystackSubState(row: Record<string, unknown> & { subscription_code: string }): Promise<void> {
  await save({
    ...row,
    pk: `PAYSTATE#${row.subscription_code}`,
    sk: "META",
    entity: "paystack_subscription",
    id: row.subscription_code,
    updated_at: nowIso(),
    gsi2pk: `PAYEMAIL#${String(row.customer_email ?? "").toLowerCase()}`,
    gsi2sk: nowIso(),
  });
}

export async function getPaystackSubState(code: string): Promise<Row | null> {
  return (await getItem(`PAYSTATE#${code}`, "META")) as unknown as Row | null;
}

export async function latestPaystackSubState(email: string): Promise<Row | null> {
  const rows = await queryItems({ pk: `PAYEMAIL#${email.toLowerCase()}`, index: "gsi2", reverse: true, limit: 1 });
  return (rows[0] as unknown as Row | undefined) ?? null;
}

export async function writeAuditRow(row: Record<string, unknown>): Promise<void> {
  const created = nowIso();
  const id = String(row.id ?? randomUUID());
  await save({
    ...row,
    id,
    pk: "AUDIT",
    sk: `${created}#${id}`,
    entity: "audit",
    created_at: created,
    gsi1pk: row.order_id ? `ORDER#${row.order_id}` : undefined,
    gsi1sk: row.order_id ? `AUDIT#${created}#${id}` : undefined,
  });
}

export async function listAudit(limit = 200): Promise<Row[]> {
  return (await queryItems({ pk: "AUDIT", reverse: true, limit })) as unknown as Row[];
}

export async function listAuditByOrder(orderId: string): Promise<Row[]> {
  return (await queryItems({ pk: `ORDER#${orderId}`, skPrefix: "AUDIT#", index: "gsi1" })) as unknown as Row[];
}

export async function addOrderEvent(orderId: string, status: string, label: string): Promise<void> {
  const created = nowIso();
  const id = randomUUID();
  await save({
    pk: `ORDER#${orderId}`,
    sk: `EVENT#${created}#${id}`,
    entity: "order_event",
    id,
    order_id: orderId,
    status,
    label,
    created_at: created,
  });
}

export async function listOrderEvents(orderId: string): Promise<Row[]> {
  return (await queryItems({ pk: `ORDER#${orderId}`, skPrefix: "EVENT#" })) as unknown as Row[];
}

export async function claimReminder(companyId: string, kind: string, dueOn: string, offsetDays: number): Promise<boolean> {
  return putItem({
    pk: `REMINDER#${companyId}`,
    sk: `${kind}#${dueOn}#${offsetDays}`,
    entity: "reminder_send",
    id: `${companyId}:${kind}:${dueOn}:${offsetDays}`,
    company_id: companyId,
    kind,
    due_on: dueOn,
    offset_days: offsetDays,
    sent_at: nowIso(),
  }, { ifNotExists: true });
}

export async function putMagicLink(tokenHash: string, email: string, ttl: number, attribution: Record<string, string> = {}): Promise<void> {
  await save({
    pk: `MAGIC#${tokenHash}`,
    sk: "META",
    entity: "magic",
    id: tokenHash,
    email,
    ttl,
    created_at: nowIso(),
    ...attribution,
  });
}

export async function consumeMagicLink(tokenHash: string): Promise<{ email: string; row: Row } | null> {
  const row = await getItem(`MAGIC#${tokenHash}`, "META");
  if (!row || row.consumed_at) return null;
  if (typeof row.ttl === "number" && row.ttl < Math.floor(Date.now() / 1000)) return null;
  const claimed = await putItem({ ...row, consumed_at: nowIso() }, { attributeNotExists: ["consumed_at"] });
  if (!claimed) return null;
  return { email: String(row.email ?? ""), row: row as unknown as Row };
}

export async function putPendingAttribution(email: string, attribution: Record<string, string>, ttl: number): Promise<void> {
  const key = email.trim().toLowerCase();
  await save({
    pk: `PENDINGATTR#${key}`,
    sk: "META",
    entity: "pending_attribution",
    id: key,
    email: key,
    ttl,
    created_at: nowIso(),
    ...attribution,
  });
}

export async function getPendingAttribution(email: string): Promise<Row | null> {
  const key = email.trim().toLowerCase();
  return (await getItem(`PENDINGATTR#${key}`, "META")) as unknown as Row | null;
}

export async function deletePendingAttribution(email: string): Promise<void> {
  await deleteItem(`PENDINGATTR#${email.trim().toLowerCase()}`, "META");
}

export async function putSession(tokenHash: string, email: string, ttl: number): Promise<void> {
  await save({
    pk: `SESSION#${tokenHash}`,
    sk: "META",
    entity: "session",
    id: tokenHash,
    email,
    ttl,
    created_at: nowIso(),
  });
}

export async function getSessionEmail(tokenHash: string): Promise<string | null> {
  const row = await getItem(`SESSION#${tokenHash}`, "META");
  if (!row) return null;
  if (typeof row.ttl === "number" && row.ttl < Math.floor(Date.now() / 1000)) return null;
  return String(row.email ?? "") || null;
}

export async function deleteSession(tokenHash: string): Promise<void> {
  await deleteItem(`SESSION#${tokenHash}`, "META");
}

export async function putContactCode(customerId: string, codeHash: string, email: string, ttl: number): Promise<void> {
  await save({
    pk: `CONTACT#${customerId}`,
    sk: "CODE",
    entity: "contact_code",
    id: customerId,
    customer_id: customerId,
    email,
    code_hash: codeHash,
    ttl,
    created_at: nowIso(),
  });
}

export async function consumeContactCode(customerId: string, codeHash: string): Promise<boolean> {
  const row = await getItem(`CONTACT#${customerId}`, "CODE");
  if (!row || row.code_hash !== codeHash || row.consumed_at) return false;
  if (typeof row.ttl === "number" && row.ttl < Math.floor(Date.now() / 1000)) return false;
  return putItem({ ...row, consumed_at: nowIso() }, { expect: { code_hash: codeHash } });
}

export async function putWaitlist(row: Row): Promise<void> {
  const created = stamp(row.created_at);
  await save({
    ...row,
    pk: `WAITLIST#${row.id}`,
    sk: "META",
    entity: "waitlist",
    created_at: created,
    gsi3pk: "LIST#WAITLIST",
    gsi3sk: `${created}#${row.id}`,
  });
}

export async function listWaitlist(): Promise<Row[]> {
  return (await queryItems({ pk: "LIST#WAITLIST", index: "gsi3", reverse: true })) as unknown as Row[];
}

export async function deleteWaitlistBefore(iso: string): Promise<number> {
  const rows = await listWaitlist();
  let count = 0;
  for (const row of rows) {
    if (String(row.created_at ?? "") < iso) {
      await deleteItem(`WAITLIST#${row.id}`, "META");
      count += 1;
    }
  }
  return count;
}

export async function putContactMessage(row: Row): Promise<void> {
  const created = stamp(row.created_at);
  await save({
    ...row,
    pk: `CONTACTMSG#${row.id}`,
    sk: "META",
    entity: "contact_message",
    created_at: created,
    gsi3pk: "LIST#CONTACT",
    gsi3sk: `${created}#${row.id}`,
  });
}

export async function deleteContactBefore(iso: string): Promise<void> {
  const rows = await queryItems({ pk: "LIST#CONTACT", index: "gsi3" });
  for (const row of rows) {
    if (String(row.created_at ?? "") < iso) await deleteItem(`CONTACTMSG#${row.id}`, "META");
  }
}

export async function putConsent(row: Row): Promise<void> {
  const created = stamp(row.created_at);
  await save({
    ...row,
    pk: row.customer_id ? `CUSTOMER#${row.customer_id}` : `CONSENT#${row.id}`,
    sk: `CONSENT#${created}#${row.id}`,
    entity: "consent_event",
    created_at: created,
  });
}

export async function listConsents(customerId: string): Promise<Row[]> {
  return (await queryItems({ pk: `CUSTOMER#${customerId}`, skPrefix: "CONSENT#" })) as unknown as Row[];
}

export async function deleteConsents(customerId: string): Promise<void> {
  await deleteChildren(`CUSTOMER#${customerId}`, "CONSENT#");
}

export async function putPrivacyRequest(row: Row): Promise<void> {
  const created = stamp(row.created_at);
  await save({
    ...row,
    pk: `PRIVACY#${row.id}`,
    sk: "META",
    entity: "privacy",
    created_at: created,
    gsi1pk: `CUSTOMER#${row.customer_id}`,
    gsi1sk: `PRIVACY#${created}#${row.id}`,
    gsi3pk: "LIST#PRIVACY",
    gsi3sk: `${String(row.due_at ?? created)}#${row.id}`,
  });
}

export async function getPrivacyRequest(id: string): Promise<Row | null> {
  return (await getItem(`PRIVACY#${id}`, "META")) as unknown as Row | null;
}

export async function listPrivacyByCustomer(customerId: string): Promise<Row[]> {
  return (await queryItems({ pk: `CUSTOMER#${customerId}`, skPrefix: "PRIVACY#", index: "gsi1", reverse: true })) as unknown as Row[];
}

export async function listPrivacy(): Promise<Row[]> {
  return (await queryItems({ pk: "LIST#PRIVACY", index: "gsi3" })) as unknown as Row[];
}

export async function putNotification(row: Row): Promise<void> {
  await save({
    ...row,
    pk: `CUSTOMER#${row.customer_id}`,
    sk: `NOTICE#${nowIso()}#${row.id}`,
    entity: "notification",
    created_at: nowIso(),
  });
}

export async function putComplianceItem(row: Row): Promise<void> {
  await save({
    ...row,
    pk: `COMPANY#${row.company_id}`,
    sk: `ITEM#${row.kind}`,
    entity: "compliance_item",
    gsi1pk: `COMPANY#${row.company_id}`,
    gsi1sk: `ITEM#${String(row.due_on ?? "")}#${row.id}`,
  });
}

export async function getComplianceItem(companyId: string, kind: string): Promise<Row | null> {
  return (await getItem(`COMPANY#${companyId}`, `ITEM#${kind}`)) as unknown as Row | null;
}

export async function listComplianceItems(companyId: string): Promise<Row[]> {
  return (await queryItems({ pk: `COMPANY#${companyId}`, skPrefix: "ITEM#" })) as unknown as Row[];
}

export async function putFiling(row: Row): Promise<void> {
  const created = stamp(row.created_at);
  await save({
    ...row,
    pk: `TASK#${row.task_id}`,
    sk: `FILING#${created}#${row.id}`,
    entity: "filing",
    created_at: created,
  });
}

export async function listFilings(taskId: string): Promise<Row[]> {
  return (await queryItems({ pk: `TASK#${taskId}`, skPrefix: "FILING#" })) as unknown as Row[];
}

export async function putMarketingConsent(row: Row): Promise<void> {
  await save({
    ...row,
    pk: `MARKETING#${row.id}`,
    sk: "META",
    entity: "marketing_consent",
    created_at: stamp(row.created_at),
  });
}

export async function putRefund(row: Row): Promise<void> {
  await save({
    ...row,
    pk: `PAYMENT#${row.payment_id}`,
    sk: `REFUND#${row.id}`,
    entity: "refund",
    created_at: stamp(row.created_at),
  });
}

export async function putRuntimeKey(name: string, value: string): Promise<boolean> {
  return putItem({
    pk: `KEY#${name}`,
    sk: "META",
    entity: "runtime_key",
    id: name,
    value,
    created_at: nowIso(),
  }, { ifNotExists: true });
}

export async function getRuntimeKey(name: string): Promise<string | null> {
  const row = await getItem(`KEY#${name}`, "META");
  return row ? String(row.value ?? "") : null;
}

export async function claimConversion(kind: string, transactionId: string): Promise<boolean> {
  return putItem({
    pk: `CONV#${kind}#${transactionId}`,
    sk: "META",
    entity: "conversion_claim",
    id: `${kind}:${transactionId}`,
    kind,
    transaction_id: transactionId,
    created_at: nowIso(),
  }, { ifNotExists: true });
}

export async function getOfflineConversion(transactionId: string): Promise<Row | null> {
  return (await getItem(`OFFLINECONV#${transactionId}`, "META")) as unknown as Row | null;
}

export async function putOfflineConversion(row: Row): Promise<boolean> {
  const created = stamp(row.created_at);
  const status = String(row.status ?? "pending");
  return putItem({
    ...row,
    pk: `OFFLINECONV#${row.id}`,
    sk: "META",
    entity: "offline_conversion",
    created_at: created,
    updated_at: nowIso(),
    gsi3pk: "LIST#OFFLINECONV",
    gsi3sk: `${created}#${row.id}`,
    gsi2pk: `OFFLINESTATUS#${status}`,
    gsi2sk: `${created}#${row.id}`,
  }, { ifNotExists: true });
}

export async function updateOfflineConversion(row: Row): Promise<void> {
  const created = stamp(row.created_at);
  const status = String(row.status ?? "pending");
  await save({
    ...row,
    pk: `OFFLINECONV#${row.id}`,
    sk: "META",
    entity: "offline_conversion",
    created_at: created,
    updated_at: nowIso(),
    gsi3pk: "LIST#OFFLINECONV",
    gsi3sk: `${created}#${row.id}`,
    gsi2pk: `OFFLINESTATUS#${status}`,
    gsi2sk: `${created}#${row.id}`,
  });
}

export async function listOfflineConversions(limit = 200): Promise<Row[]> {
  return (await queryItems({ pk: "LIST#OFFLINECONV", index: "gsi3", reverse: true, limit })) as unknown as Row[];
}
