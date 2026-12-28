import { randomUUID } from "node:crypto";
import {
  claimPaystackEvent,
  deletePaystackEvent,
  getCustomerByEmail,
  getOrder,
  getPaystackSubState,
  latestPayment,
  listOrdersByCustomer,
  listSubscriptionsByCustomer,
  paymentByReference,
  putOrder,
  putPayment,
  putPaystackSubState,
  putSubscription,
  subscriptionByPaystackCode,
} from "@/lib/data";
import { notifyCustomer } from "@/lib/email/send";
import { applyLifecycle, paystackEventKey } from "./idempotency";
import { fulfillPaidOrder } from "./fulfill";
import { paystackConfigured, PaystackPaymentProvider, paystackSecret } from "./paystack";
import { verifyPaystackSignature } from "./signature";

type PaystackEvent = {
  event?: string;
  data?: Record<string, unknown>;
};

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function nested(data: Record<string, unknown>, key: string): Record<string, unknown> {
  const value = data[key];
  return value && typeof value === "object" ? value as Record<string, unknown> : {};
}

export async function handlePaystackWebhook(rawBody: string, signature: string): Promise<Response> {
  const secret = paystackSecret();
  if (!paystackConfigured()) {
    return new Response("Paystack is not configured", { status: 503 });
  }
  if (!verifyPaystackSignature(rawBody, signature, secret)) {
    return new Response("Invalid signature", { status: 401 });
  }
  let payload: PaystackEvent;
  try {
    payload = JSON.parse(rawBody) as PaystackEvent;
  } catch {
    return new Response("Invalid payload", { status: 400 });
  }
  const event = text(payload.event);
  const data = payload.data ?? {};
  const key = paystackEventKey(event, data);
  const claimed = await claimPaystackEvent(key, event, text(data.reference));
  if (!claimed) return new Response("ok", { status: 200 });
  try {
    await applyPaystackEvent(event, data);
  } catch (error) {
    await deletePaystackEvent(key);
    console.error("paystack webhook failed", error instanceof Error ? error.message : "unknown");
    return new Response("Webhook processing failed", { status: 500 });
  }
  return new Response("ok", { status: 200 });
}

export async function applyPaystackEvent(event: string, data: Record<string, unknown>): Promise<void> {
  if (event === "charge.success") {
    await applyChargeSuccess(data);
    return;
  }
  if (event === "subscription.create") {
    await applySubscriptionCreate(data);
    return;
  }
  if (event === "subscription.disable" || event === "subscription.not_renew" || event === "invoice.payment_failed" || event === "invoice.update") {
    await applySubscriptionLifecycle(event, data);
    return;
  }
  if (event === "refund.processed" || event === "charge.dispute.create" || event === "charge.dispute.resolve") {
    await applyRefundOrDispute(event, data);
  }
}

async function applyRefundOrDispute(event: string, data: Record<string, unknown>): Promise<void> {
  const reference = text(data.reference) || text(nested(data, "transaction").reference);
  if (!reference) return;
  const payment = await paymentByReference(reference);
  if (!payment) return;
  const orderId = String(payment.order_id ?? "");
  const order = orderId ? await getOrder(orderId) : null;
  const status = event === "charge.dispute.create" ? "chargeback" : event === "refund.processed" ? "refunded" : String(payment.status);
  if (event === "charge.dispute.resolve" && text(data.status) === "declined") return;
  await putPayment({ ...payment, id: String(payment.id), status });
  if (order) await putOrder({ ...order, id: orderId, status });
  const { retractOfflineConversion } = await import("@/lib/conversions");
  await retractOfflineConversion(reference, status === "chargeback" ? "chargeback" : "refund");
}

async function applyChargeSuccess(data: Record<string, unknown>): Promise<void> {
  const reference = text(data.reference);
  if (!reference) return;
  const payment = await paymentByReference(reference);
  if (payment) {
    if (payment.status === "paid") return;
    const order = await getOrder(String(payment.order_id));
    if (!order) return;
    const verified = await new PaystackPaymentProvider().verify(reference, Number(payment.amount_cents));
    if (verified.status !== "paid") throw new Error("Paystack verify did not confirm the charge");
    const ok = await fulfillPaidOrder(String(payment.order_id), String(order.customer_id));
    if (!ok) throw new Error("Paid order could not be fulfilled");
    return;
  }
  await applyRenewal(data);
}

async function applyRenewal(data: Record<string, unknown>): Promise<void> {
  const reference = text(data.reference);
  const amount = Number(data.amount ?? 0);
  const currency = text(data.currency) || "ZAR";
  if (!reference || currency !== "ZAR" || amount <= 0) return;
  const subscriptionCode = text(nested(data, "subscription").subscription_code) || text(data.subscription_code);
  const plan = text(nested(data, "plan").plan_code);
  const email = text(nested(data, "customer").email);
  let local = subscriptionCode ? await subscriptionByPaystackCode(subscriptionCode) : null;
  if (!local && email && plan) {
    const customer = await getCustomerByEmail(email);
    if (customer) {
      const subs = await listSubscriptionsByCustomer(String(customer.id));
      local = subs.find((row) => row.paystack_plan_code === plan) ?? null;
    }
  }
  if (!local) return;
  const verified = await new PaystackPaymentProvider().verify(reference, amount);
  if (verified.status !== "paid") throw new Error("Renewal verify did not confirm the charge");
  const next = applyLifecycle(String(local.status), "charge.success");
  await putSubscription({ ...local, id: String(local.id), status: next });
  if (await paymentByReference(reference)) return;
  const orderId = randomUUID();
  await putOrder({
    id: orderId,
    customer_id: local.customer_id,
    company_id: local.company_id,
    kind: "renewal",
    status: "paid",
    amount_cents: amount,
    fee_lines: [],
    payload: {},
    sample: false,
  });
  await putPayment({
    id: randomUUID(),
    order_id: orderId,
    provider: "paystack",
    provider_reference: reference,
    status: "paid",
    amount_cents: amount,
    raw_event_key: verified.eventKey,
    customer_email: email,
  });
}

async function customerHasPaid(customerId: string): Promise<boolean> {
  const orders = await listOrdersByCustomer(customerId);
  for (const order of orders) {
    const payment = await latestPayment(String(order.id));
    if (payment?.status === "paid") return true;
  }
  return false;
}

async function applySubscriptionCreate(data: Record<string, unknown>): Promise<void> {
  const code = text(data.subscription_code);
  if (!code) return;
  const email = text(nested(data, "customer").email);
  const plan = text(nested(data, "plan").plan_code) || text(data.plan_code);
  const token = text(data.email_token);
  const quantity = Number(data.quantity ?? 1) || 1;
  const status = text(data.status) || "active";
  await putPaystackSubState({
    subscription_code: code,
    email_token: token,
    plan_code: plan,
    customer_email: email,
    status,
    quantity,
  });
  let local = await subscriptionByPaystackCode(code);
  if (!local && email) {
    const customer = await getCustomerByEmail(email);
    if (customer) {
      const subs = await listSubscriptionsByCustomer(String(customer.id));
      local = subs.find((row) => !row.paystack_subscription_code && (!row.paystack_plan_code || row.paystack_plan_code === plan)) ?? null;
    }
  }
  if (!local) return;
  const paid = await customerHasPaid(String(local.customer_id));
  const next = paid ? applyLifecycle(local.status === "pending" ? "pending" : String(local.status), "subscription.create") : local.status === "active" ? "active" : "pending";
  await putSubscription({
    ...local,
    id: String(local.id),
    paystack_subscription_code: code,
    paystack_email_token: token,
    paystack_plan_code: plan,
    quantity,
    status: next,
  });
}

async function applySubscriptionLifecycle(event: string, data: Record<string, unknown>): Promise<void> {
  const subscription = nested(data, "subscription");
  const code = text(data.subscription_code) || text(subscription.subscription_code);
  if (!code) return;
  const local = await subscriptionByPaystackCode(code);
  if (!local) return;
  if (event === "invoice.update" && text(data.status) !== "success" && data.paid !== true) return;
  const next = applyLifecycle(String(local.status), event === "invoice.update" ? "charge.success" : event);
  await putSubscription({ ...local, id: String(local.id), status: next });
  if (next === "past_due") {
    await notifyCustomer(String(local.customer_id), { kind: "dunning", subscription: local.tier === "plus" ? "Plus" : "Base" });
  }
  const state = await getPaystackSubState(code);
  await putPaystackSubState({
    ...(state ?? {}),
    subscription_code: code,
    status: next,
    email_token: String(state?.email_token ?? local.paystack_email_token ?? ""),
    plan_code: String(state?.plan_code ?? local.paystack_plan_code ?? ""),
    customer_email: String(state?.customer_email ?? ""),
    quantity: Number(state?.quantity ?? local.quantity ?? 1),
  });
}
