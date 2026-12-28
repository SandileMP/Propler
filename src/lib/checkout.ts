import { randomUUID } from "node:crypto";
import { checkoutTotal } from "@/config/pricing";
import { site } from "@/config/site";
import { decryptField, encryptField } from "./crypto-fields";
import {
  addOrderEvent,
  claimPaymentPaid,
  getCompany,
  getDraft,
  getDraftById,
  getOrder,
  latestPayment,
  putChild,
  putCompany,
  putDocument,
  putDraft,
  putKyc,
  putOrder,
  putPayment,
  putPerson,
  writeAuditRow,
} from "./data";
import { getKycProvider } from "./kyc/sample";
import { getPaymentProvider } from "./payments";

export type Director = {
  fullName: string;
  idKind: "sa_id" | "passport";
  idNumber: string;
  email: string;
  mobile: string;
  address: string;
  idDocumentId?: string;
  selfieDocumentId?: string;
  proofOfAddressDocumentId?: string;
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

function emptyDraft(id: string, customerId: string): Draft {
  return {
    id,
    customer_id: customerId,
    step: "names",
    with_name: true,
    names: [],
    business_activity: "",
    directors: [],
    shareholders: [],
    registered_address: "",
    contact_email: "",
    contact_mobile: "",
    contact_verified: false,
    add_compliance: false,
    email_users: 0,
    add_domain: false,
    domain_name: "",
    accepted_terms: false,
    marketing_opt_in: false,
  };
}

export async function getOrCreateDraft(customerId: string): Promise<Draft> {
  const existing = await getDraft(customerId);
  if (existing) {
    const stored = parseJson<Director[]>(existing.directors, []);
    const directors = await revealDirectors(stored);
    if (stored.some((director) => director.idNumber && !looksEncrypted(director.idNumber))) {
      await putDraft({ ...existing, id: String(existing.id), directors: await protectDirectors(directors) });
    }
    return {
      ...emptyDraft(String(existing.id), customerId),
      ...existing,
      id: String(existing.id),
      customer_id: customerId,
      names: parseJson<string[]>(existing.names, []),
      directors,
      shareholders: parseJson<Shareholder[]>(existing.shareholders, []),
      with_name: existing.with_name !== false,
      contact_verified: Boolean(existing.contact_verified),
      add_compliance: Boolean(existing.add_compliance),
      add_domain: Boolean(existing.add_domain),
      accepted_terms: Boolean(existing.accepted_terms),
      marketing_opt_in: Boolean(existing.marketing_opt_in),
      email_users: Number(existing.email_users ?? 0),
    };
  }
  const draft = emptyDraft(randomUUID(), customerId);
  await putDraft(draft);
  return draft;
}

export async function saveDraft(id: string, patch: Record<string, unknown>): Promise<void> {
  const current = await getDraftById(id);
  if (!current) return;
  const next: Record<string, unknown> & { id: string; customer_id: string } = {
    ...current,
    ...patch,
    id,
    customer_id: String(current.customer_id),
  };
  if (Array.isArray(patch.directors)) next.directors = await protectDirectors(patch.directors as Director[]);
  await putDraft(next);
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
  await putCompany({
    id: companyId,
    customer_id: customerId,
    legal_name: legalName,
    status: "pending_registration",
    sample: false,
  });
  await putOrder({
    id: orderId,
    customer_id: customerId,
    company_id: companyId,
    kind: "registration",
    status: "awaiting_payment",
    with_name: draft.with_name,
    amount_cents: totals.totalZar * 100,
    fee_lines: totals.lines,
    payload: {
      proposedNames: draft.names,
      businessActivity: draft.business_activity,
      directors: draft.directors.map((d) => ({
        fullName: d.fullName,
        idKind: d.idKind,
        idHint: d.idNumber.slice(-4),
        email: d.email,
        mobile: d.mobile,
        address: d.address,
        idDocumentId: d.idDocumentId ?? "",
        selfieDocumentId: d.selfieDocumentId ?? "",
        proofOfAddressDocumentId: d.proofOfAddressDocumentId ?? "",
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
    },
    sample: false,
  });
  const provider = getPaymentProvider();
  const checkout = await provider.createCheckout({
    orderId,
    amountCents: totals.totalZar * 100,
    currency: "ZAR",
    returnPath: `/start/confirmation/${orderId}`,
    email: draft.contact_email || draft.directors[0]?.email || "",
  });
  await putPayment({
    id: randomUUID(),
    order_id: orderId,
    provider: provider.name,
    provider_reference: checkout.reference,
    status: "pending",
    amount_cents: totals.totalZar * 100,
    customer_email: draft.contact_email || draft.directors[0]?.email || "",
  });
  await addEvent(orderId, "awaiting_payment", "Order created. Payment is not verified yet.");
  await audit(orderId, customerId, "order_created", "Checkout created a pending payment. Nothing was filed with CIPC.");
  const kyc = getKycProvider();
  for (const director of draft.directors) {
    const subject = { fullName: director.fullName, idKind: director.idKind, idNumber: director.idNumber };
    const result = await kyc.verify(subject);
    const liveness = await kyc.startLiveness(subject);
    const status = result.status === "failed" || liveness.status === "failed" ? "failed" : "review";
    const personId = randomUUID();
    const parts = director.fullName.trim().split(/\s+/);
    await putPerson({
      id: personId,
      customer_id: customerId,
      full_name: parts.slice(0, -1).join(" ") || director.fullName,
      surname: parts.length > 1 ? parts[parts.length - 1] : "",
      id_hint: director.idNumber.slice(-4),
      email: director.email,
      mobile: director.mobile,
      residential_address: director.address,
      synthetic: false,
    });
    await putKyc({
      id: randomUUID(),
      person_id: personId,
      customer_id: customerId,
      order_id: orderId,
      status,
      provider: result.provider,
      reference: result.reference,
      liveness_status: liveness.status,
      id_document_id: director.idDocumentId ?? "",
      selfie_document_id: director.selfieDocumentId ?? "",
      proof_of_address_document_id: director.proofOfAddressDocumentId ?? "",
    });
    await putChild(`ORDER#${orderId}`, `KYCCHECK#${personId}`, {
      id: personId,
      order_id: orderId,
      person_id: personId,
      subject_name: director.fullName,
      id_kind: director.idKind,
      id_hint: director.idNumber.slice(-4),
      status,
      provider: result.provider,
      reference: result.reference,
    });
  }
  return orderId;
}

export async function verifySamplePayment(orderId: string, customerId: string): Promise<"paid" | "pending" | "missing"> {
  const order = await getOrder(orderId);
  if (!order || order.customer_id !== customerId) return "missing";
  const payment = await latestPayment(orderId);
  if (!payment) return "missing";
  if (payment.status === "paid" || order.status !== "awaiting_payment") return "paid";
  const result = await getPaymentProvider().verify(String(payment.provider_reference), Number(order.amount_cents));
  if (result.status !== "paid") return "pending";
  const claimed = await claimPaymentPaid(String(payment.id), { raw_event_key: result.eventKey });
  if (!claimed && payment.status !== "paid") {
    const again = await latestPayment(orderId);
    if (again?.status !== "paid") return "pending";
  }
  if (order.status === "awaiting_payment") {
    await putOrder({ ...order, id: orderId, status: "queued" });
  }
  await addEvent(orderId, "paid", "Payment verified by the server");
  await addEvent(orderId, "queued", "Queued for manual filing. No government portal is contacted automatically.");
  await audit(orderId, "system", "payment_verified", `Sample provider reference ${result.reference}`);
  const payload = parseJson<{ addCompliance?: boolean; emailUsers?: number; addDomain?: boolean; domainName?: string }>(order.payload, {});
  if (payload.addCompliance && order.company_id) {
    const { refreshCompanyCalendar } = await import("./compliance/sync");
    await refreshCompanyCalendar(String(order.company_id));
  }
  if ((payload.emailUsers ?? 0) > 0 || payload.addDomain) {
    await putChild(`ORDER#${orderId}`, `EMAILORDER#${randomUUID()}`, {
      id: randomUUID(),
      customer_id: customerId,
      order_id: orderId,
      domain_name: payload.domainName || "example.co.za",
      mailbox_count: payload.emailUsers ?? 0,
      status: "queued",
      dns_notes: "DNS records appear after an operator marks the mailbox ready. No registrar API is called.",
      sample: false,
    });
  }
  void getCompany;
  void putDocument;
  return "paid";
}

export async function addEvent(orderId: string, status: string, label: string): Promise<void> {
  await addOrderEvent(orderId, status, label);
}

export async function audit(orderId: string, actor: string, action: string, detail: string): Promise<void> {
  await writeAuditRow({
    id: randomUUID(),
    order_id: orderId,
    actor_sub: actor,
    action,
    detail,
  });
}

export function namesFromForm(form: FormData): string[] {
  const names: string[] = [];
  for (let i = 1; i <= site.nameOptionLimit; i += 1) {
    const value = String(form.get(`name${i}`) ?? "").trim();
    if (value) names.push(value.slice(0, 120));
  }
  return names;
}
