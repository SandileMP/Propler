import { pricing } from "@/config/pricing";
import { googleAdsSendTo } from "@/config/ads";
import { sanitizeAttribution } from "./attribution";
import { consentFromCookieHeader, type ConsentChoice } from "./consent-choice";
import {
  claimConversion,
  getCustomer,
  getOfflineConversion,
  getOrder,
  latestPayment,
  listOfflineConversions,
  putOfflineConversion,
  updateOfflineConversion,
  type Row,
} from "./data";
import { paystackLive } from "./payments/paystack";

export type PaymentConversion = {
  transactionId: string;
  value: number;
  currency: "ZAR";
  email: string;
  phone: string;
  sendTo: string;
};

const unpaid = new Set(["awaiting_payment", "cancelled", "failed"]);

export function registrationConversionValue(order: Row): number | null {
  if (String(order.kind ?? "") !== "registration") return null;
  return order.with_name === false ? pricing.registration.unnamedTotalZar : pricing.registration.totalZar;
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function e164Phone(value: string): string {
  const raw = value.trim();
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (raw.startsWith("+") && digits.length >= 10 && digits.length <= 15) return `+${digits}`;
  if (digits.startsWith("27") && digits.length === 11) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 10) return `+27${digits.slice(1)}`;
  return "";
}

export async function verifiedPaidRegistration(orderId: string, customerId: string): Promise<{ order: Row; payment: Row } | null> {
  const order = await getOrder(orderId);
  if (!order || String(order.customer_id) !== customerId) return null;
  if (String(order.kind ?? "") !== "registration") return null;
  if (unpaid.has(String(order.status ?? "")) || String(order.status ?? "") === "refunded" || String(order.status ?? "") === "chargeback") return null;
  const payment = await latestPayment(orderId);
  if (!payment || String(payment.status) !== "paid") return null;
  return { order, payment };
}

export async function claimRegistrationStart(draftId: string): Promise<boolean> {
  return claimConversion("registration_start", draftId);
}

export async function browserPaymentConversion(
  orderId: string,
  customerId: string,
  consent: ConsentChoice,
): Promise<PaymentConversion | null> {
  const verified = await verifiedPaidRegistration(orderId, customerId);
  if (!verified) return null;
  const value = registrationConversionValue(verified.order);
  if (value == null) return null;
  const transactionId = String(verified.payment.provider_reference ?? "");
  if (!transactionId) return null;
  if (!consent.ads) return null;
  const claimed = await claimConversion("registration_payment", transactionId);
  if (!claimed) return null;
  const customer = await getCustomer(customerId);
  return {
    transactionId,
    value,
    currency: "ZAR",
    email: normalizeEmail(String(customer?.email ?? verified.payment.customer_email ?? "")),
    phone: e164Phone(String(customer?.phone ?? "")),
    sendTo: googleAdsSendTo("payment"),
  };
}

export async function recordOfflineConversion(orderId: string): Promise<void> {
  const order = await getOrder(orderId);
  if (!order || String(order.kind ?? "") !== "registration") return;
  const payment = await latestPayment(orderId);
  if (!payment || String(payment.status) !== "paid") return;
  const value = registrationConversionValue(order);
  if (value == null) return;
  const transactionId = String(payment.provider_reference ?? "");
  if (!transactionId) return;
  const attribution = sanitizeAttribution(order);
  const live = paystackLive();
  await putOfflineConversion({
    id: transactionId,
    order_id: orderId,
    customer_id: String(order.customer_id ?? ""),
    gclid: attribution.gclid,
    gbraid: attribution.gbraid,
    wbraid: attribution.wbraid,
    conversion_time: new Date().toISOString(),
    conversion_value: value,
    currency: "ZAR",
    transaction_id: transactionId,
    consent_state: attribution.consent_state || "denied",
    status: live ? "pending" : "test",
    live,
  });
}

export async function retractOfflineConversion(transactionId: string, reason: "refund" | "chargeback"): Promise<void> {
  const row = await getOfflineConversion(transactionId);
  if (!row) return;
  await updateOfflineConversion({
    ...row,
    id: transactionId,
    status: reason === "chargeback" ? "chargeback" : "refunded",
    retracted_at: new Date().toISOString(),
  });
}

export function offlineConversionCsv(rows: Row[]): string {
  const pending = rows.filter((row) => String(row.status) === "pending" && row.live !== false);
  const lines = [
    "Parameters:TimeZone=+0000",
    "Google Click ID,GBRAID,WBRAID,Conversion Name,Conversion Time,Conversion Value,Conversion Currency,Order ID,Ad User Data,Ad Personalization",
  ];
  for (const row of pending) {
    const consent = String(row.consent_state ?? "");
    const ads = consent === "ads" || consent === "ads_personalization" ? "Granted" : "Denied";
    const personal = consent === "ads_personalization" ? "Granted" : "Denied";
    lines.push([
      csv(row.gclid),
      csv(row.gbraid),
      csv(row.wbraid),
      "Registration payment",
      csv(String(row.conversion_time ?? "").replace("T", " ").replace(/\.\d+Z$/, "")),
      String(row.conversion_value ?? ""),
      String(row.currency ?? "ZAR"),
      csv(row.transaction_id ?? row.id),
      ads,
      personal,
    ].join(","));
  }
  return `${lines.join("\n")}\n`;
}

function csv(value: unknown): string {
  const text = value == null ? "" : String(value);
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export async function pendingOfflineConversions(): Promise<Row[]> {
  return (await listOfflineConversions()).filter((row) => String(row.status) === "pending");
}

export function consentFromRequest(request: Request): ConsentChoice {
  return consentFromCookieHeader(request.headers.get("cookie"));
}
