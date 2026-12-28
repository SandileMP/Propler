import { randomUUID } from "node:crypto";
import { offer } from "@/config/offer";
import { productionRuntime } from "@/config/launch";
import { checkoutTotal, pricing, type SubscriptionTier } from "@/config/pricing";
import { productForTask, productForTier } from "@/config/catalogue";
import { entitlementsFor } from "./subscriptions";
import { audit, addEvent } from "./checkout";
import { encryptField, contentHash } from "./crypto-fields";
import {
  claimPaymentPaid,
  deleteChildren,
  getApplication as readApplication,
  getCustomer,
  getInvitationByHash,
  getKyc,
  getOrder,
  getPerson,
  latestPayment,
  listApplicationPeople,
  listChildren,
  putApplication,
  putApplicationPerson,
  putCompany,
  putDomain,
  putInvitation,
  putKyc,
  putMailbox,
  putOrder,
  putPayment,
  putPerson,
  putSubscription,
  putTask,
  type Row,
} from "./data";
import { getKycProvider } from "./kyc/sample";
import { attributionFields, sanitizeAttribution } from "./attribution";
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

function toApplication(row: Row): Application {
  return {
    id: String(row.id),
    customer_id: String(row.customer_id),
    status: String(row.status ?? "draft"),
    with_name: row.with_name !== false,
    names: asNames(row.names),
    fallback: String(row.fallback ?? ""),
    eligibility: asObject(row.eligibility),
    company_details: asObject(row.company_details),
    data_version: Number(row.data_version ?? 1),
  };
}

export async function createApplication(customerId: string): Promise<string> {
  const id = randomUUID();
  const customer = await getCustomer(customerId);
  await putApplication({
    id,
    customer_id: customerId,
    status: "draft",
    with_name: true,
    names: [],
    fallback: "",
    eligibility: {},
    company_details: {},
    data_version: 1,
    ...attributionFields(sanitizeAttribution(customer ?? {})),
  });
  return id;
}

export async function getApplication(id: string, customerId: string): Promise<Application | null> {
  const row = await readApplication(id);
  if (!row || row.customer_id !== customerId) return null;
  return toApplication(row);
}

export async function updateApplication(id: string, customerId: string, patch: Record<string, unknown>): Promise<void> {
  const row = await readApplication(id);
  if (!row || row.customer_id !== customerId) return;
  await putApplication({
    ...row,
    ...patch,
    id,
    customer_id: customerId,
    data_version: Number(row.data_version ?? 1) + 1,
  });
  await deleteChildren(`APP#${id}`, "CONSENT#", (item) => item.kind === "director_consent");
  await deleteChildren(`APP#${id}`, "MANDATE#");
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
  await putPerson({
    id: personId,
    customer_id: input.customerId,
    full_name: input.fullName,
    surname: input.surname,
    id_ciphertext: await encryptField(input.idNumber),
    id_hint: maskId(input.idNumber),
    email: input.email,
    mobile: input.mobile,
    residential_address: input.residential,
    postal_address: input.postal,
    synthetic: !productionRuntime(),
  });
  await putApplicationPerson(input.applicationId, personId, "director");
  const token = randomUUID();
  await putInvitation({
    id: randomUUID(),
    application_id: input.applicationId,
    person_id: personId,
    token_hash: contentHash(token),
    expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    completed_at: null,
  });
  await putKyc({
    id: randomUUID(),
    person_id: personId,
    status: "not_started",
    provider: productionRuntime() ? "manual-kyc" : "sample-kyc",
    reference: `pending-${personId.slice(0, 8)}`,
    liveness_status: "not_started",
  });
  return token;
}

export async function listDirectors(applicationId: string) {
  const links = await listApplicationPeople(applicationId, "director");
  const directors = [];
  for (const link of links) {
    const person = await getPerson(String(link.person_id));
    if (!person) continue;
    directors.push({
      id: String(person.id),
      full_name: String(person.full_name ?? ""),
      surname: String(person.surname ?? ""),
      id_hint: String(person.id_hint ?? ""),
      email: String(person.email ?? ""),
      mobile: String(person.mobile ?? ""),
    });
  }
  return directors;
}

export async function invitationByToken(token: string) {
  const row = await getInvitationByHash(contentHash(token));
  if (!row) return null;
  return {
    id: String(row.id),
    application_id: String(row.application_id),
    person_id: String(row.person_id),
    expires_at: String(row.expires_at),
    completed_at: row.completed_at ? String(row.completed_at) : null,
  };
}

export async function completeInviteKyc(
  token: string,
  idNumber: string,
  pep: boolean,
  documents?: { idDocumentId?: string; selfieDocumentId?: string; proofOfAddressDocumentId?: string },
): Promise<"ok" | "invalid" | "failed"> {
  const invite = await invitationByToken(token);
  if (!invite || invite.completed_at || new Date(invite.expires_at).getTime() < Date.now()) return "invalid";
  const person = await getPerson(invite.person_id);
  if (!person) return "invalid";
  const subject = {
    fullName: `${person.full_name} ${person.surname}`,
    idKind: "sa_id" as const,
    idNumber,
  };
  const result = await getKycProvider().verify(subject);
  const liveness = await getKycProvider().startLiveness(subject);
  const status = result.status === "failed" || liveness.status === "failed" ? "failed" : "submitted";
  const current = await getKyc(invite.person_id);
  await putKyc({
    ...(current ?? {}),
    id: String(current?.id ?? randomUUID()),
    person_id: invite.person_id,
    status: pep && status !== "failed" ? "submitted" : status,
    reference: result.reference,
    liveness_status: liveness.status,
    provider: result.provider,
    pep,
    id_document_id: documents?.idDocumentId ?? current?.id_document_id ?? "",
    selfie_document_id: documents?.selfieDocumentId ?? current?.selfie_document_id ?? "",
    proof_of_address_document_id: documents?.proofOfAddressDocumentId ?? current?.proof_of_address_document_id ?? "",
  });
  if (status === "failed") return "failed";
  const stored = await getInvitationByHash(contentHash(token));
  if (stored) await putInvitation({ ...stored, id: String(stored.id), completed_at: new Date().toISOString() });
  return "ok";
}

export async function recordConsent(applicationId: string, signer: string, kind: string, version: string, body: string) {
  const { putChild } = await import("./data");
  await putChild(`APP#${applicationId}`, `CONSENT#${kind}#${signer}`, {
    id: randomUUID(),
    application_id: applicationId,
    kind,
    signer,
    document_version: version,
    content_hash: contentHash(body),
  });
}

export async function recordMandate(applicationId: string, signer: string) {
  const { putChild } = await import("./data");
  await putChild(`APP#${applicationId}`, "MANDATE#v1", {
    id: randomUUID(),
    application_id: applicationId,
    filing_types: "name_reservation,incorporation,initial_beneficial_ownership",
    signer,
    document_version: "v1",
    content_hash: contentHash(`mandate:${applicationId}:v1`),
  });
}

export async function checkoutBlocker(applicationId: string): Promise<string | null> {
  const directors = await listDirectors(applicationId);
  if (directors.length === 0) return "Add at least one director before payment.";
  for (const director of directors) {
    const kyc = await getKyc(director.id);
    if (kyc?.status !== "verified") return "Each director must complete their own identity check before payment.";
    const consents = await listChildren(`APP#${applicationId}`, "CONSENT#");
    const consent = consents.find((row) => row.signer === director.id && row.kind === "director_consent");
    if (!consent) return "Each director must consent before payment.";
  }
  const mandates = await listChildren(`APP#${applicationId}`, "MANDATE#");
  if (mandates.length === 0) return "Record the filing mandate before payment.";
  const holdings = await listChildren(`APP#${applicationId}`, "SHARE#");
  if (!holdings.some((row) => String(row.holder_name ?? "").trim().length > 1)) return "Record the shareholder before payment.";
  const owners = await listChildren(`APP#${applicationId}`, "BO#");
  if (!owners.some((row) => String(row.full_name ?? "").trim().length > 1)) return "Record the beneficial owner before payment.";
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
  const customer = await getCustomer(customerId);
  const appForAttr = await readApplication(application.id);
  const attribution = sanitizeAttribution(
    appForAttr?.captured_at || appForAttr?.gclid ? appForAttr : customer ?? {},
  );
  const snapshot = {
    ...totals,
    includesInitialBo: offer.registrationIncludesInitialBo,
    capturedAt: new Date().toISOString(),
  };
  await putOrder({
    id: orderId,
    customer_id: customerId,
    application_id: application.id,
    kind: "registration",
    status: "awaiting_payment",
    with_name: application.with_name,
    amount_cents: totals.totalZar * 100,
    fee_lines: totals.lines,
    payload: { applicationId: application.id, tier, domain, emailUsers },
    price_snapshot: snapshot,
    subscription_tier: tier,
    product_code: "registration",
    sample: false,
    ...attributionFields(attribution),
  });
  const app = await readApplication(application.id);
  if (app) await putApplication({ ...app, id: application.id, subscription_tier: tier });
  const provider = getPaymentProvider();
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
        email: String(customer?.email ?? ""),
      });
  await putPayment({
    id: randomUUID(),
    order_id: orderId,
    provider: provider.name,
    provider_reference: checkout.reference,
    status: "pending",
    amount_cents: totals.totalZar * 100,
    customer_email: String(customer?.email ?? ""),
  });
  if (app) await putApplication({ ...app, id: application.id, status: "awaiting_payment", subscription_tier: tier });
  await addEvent(orderId, "awaiting_payment", "Checkout created. Payment is not verified yet.");
  await audit(orderId, customerId, "checkout_created", "Price snapshot stored. Nothing filed with CIPC.");
  return orderId;
}

export async function markPaidAndQueue(orderId: string, customerId: string): Promise<boolean> {
  const order = await getOrder(orderId);
  if (!order || order.customer_id !== customerId) return false;
  const payment = await latestPayment(orderId);
  if (!payment) return false;
  if (payment.status === "paid" || order.status !== "awaiting_payment") {
    return payment.status === "paid" || order.status !== "awaiting_payment";
  }
  const verified = await getPaymentProvider().verify(String(payment.provider_reference), Number(order.amount_cents));
  if (verified.status !== "paid") return false;
  const claimed = await claimPaymentPaid(String(payment.id), {
    raw_event_key: verified.eventKey,
    authorization_code: verified.authorizationCode ?? "",
    customer_email: verified.customerEmail || payment.customer_email || "",
  });
  if (!claimed) return true;
  await putOrder({ ...order, id: orderId, status: "kyc_review" });
  if (order.application_id) {
    const app = await readApplication(String(order.application_id));
    if (app) await putApplication({ ...app, id: String(order.application_id), status: "kyc_review" });
  }
  await addEvent(orderId, "paid", "Payment verified");
  await addEvent(orderId, "kyc_review", "Waiting for KYC review before filing");
  await audit(orderId, "system", "payment_verified", verified.reference);

  const companyId = randomUUID();
  await putCompany({
    id: companyId,
    customer_id: customerId,
    legal_name: "Pending registration",
    status: "pending_registration",
    sample: false,
  });
  await putOrder({ ...(await getOrder(orderId))!, id: orderId, company_id: companyId, status: "kyc_review" });
  const tasks = [
    ["name_reservation", "ready"],
    ["incorporation", "blocked"],
    ["initial_beneficial_ownership", "scheduled"],
    ["sars_income_tax_number", "scheduled"],
  ] as const;
  const due = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const sla = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
  for (const [kind, status] of tasks) {
    await putTask({
      id: randomUUID(),
      company_id: companyId,
      order_id: orderId,
      kind,
      status,
      due_on: due,
      product_code: productForTask(kind)?.code ?? "registration",
      sla_due_at: sla,
    });
  }
  const payload = asObject(order.payload);
  const tier = order.subscription_tier === "plus" || order.subscription_tier === "base"
    ? order.subscription_tier
    : payload.tier === "plus" || payload.tier === "base" ? payload.tier : null;
  if (tier === "base" || tier === "plus") {
    await putSubscription({
      id: randomUUID(),
      customer_id: customerId,
      company_id: companyId,
      status: "active",
      price_cents: pricing.tiers[tier as SubscriptionTier].annualZar * 100,
      tier,
      entitlements: entitlementsFor(tier as SubscriptionTier),
      product_code: productForTier(tier as SubscriptionTier).code,
      product_kind: "compliance",
    });
    if (tier === "plus") {
      await putTask({
        id: randomUUID(),
        company_id: companyId,
        order_id: orderId,
        kind: "csd",
        status: "awaiting_customer_data",
        due_on: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        product_code: "compliance-plus",
        sla_due_at: sla,
      });
    }
  }
  if (payload.domain || Number(payload.emailUsers ?? 0) > 0) {
    const application = order.application_id ? await readApplication(String(order.application_id)) : null;
    const names = asNames(application?.names);
    const slug = (names[0] || "company").toLowerCase().replace(/[^a-z0-9]+/g, "") || "company";
    const domainId = randomUUID();
    await putDomain({
      id: domainId,
      customer_id: customerId,
      company_id: companyId,
      domain_name: `${slug}.co.za`,
      status: "requested",
      registrant_name: names[0] || "Pending registration",
    });
    if (Number(payload.emailUsers ?? 0) > 0) {
      await putMailbox({
        id: randomUUID(),
        domain_id: domainId,
        local_part: "hello",
        display_name: names[0] || "Pending registration",
        status: "requested",
      });
    }
  }
  return true;
}

export async function transitionOrder(orderId: string, to: string, actor: string, reason: string): Promise<string | null> {
  const order = await getOrder(orderId);
  if (!order) return "Order not found";
  if (!canTransitionRegistration(String(order.status), to, order.with_name !== false)) {
    return `Cannot move from ${order.status} to ${to}`;
  }
  await putOrder({ ...order, id: orderId, status: to, exception_reason: reason });
  if (order.application_id) {
    const app = await readApplication(String(order.application_id));
    if (app) await putApplication({ ...app, id: String(order.application_id), status: to });
  }
  await addEvent(orderId, to, reason || `Status changed to ${to}`);
  await audit(orderId, actor, "status_change", `${order.status} -> ${to}`);
  return null;
}
