import { randomUUID } from "node:crypto";
import { productForTier } from "@/config/catalogue";
import { pricing, type SubscriptionTier } from "@/config/pricing";
import { addEvent, audit } from "@/lib/checkout";
import {
  claimPaymentPaid,
  getOrder,
  latestPayment,
  latestPaystackSubState,
  listSubscriptionsByCompany,
  putDomain,
  putMailbox,
  putOrder,
  putPaystackSubState,
  putSubscription,
} from "@/lib/data";
import { recordOfflineConversion } from "@/lib/conversions";
import { markPaidAndQueue } from "@/lib/registration";
import { entitlementsFor } from "@/lib/subscriptions";
import { notifyCustomer } from "@/lib/email/send";
import { getPaymentProvider, paystackConfigured } from "./index";
import {
  createPaystackSubscription,
  disablePaystackSubscription,
  nextPeriodStart,
  planCode,
  syncPaystackPlans,
} from "./paystack";

type OrderRow = {
  id: string;
  customer_id: string;
  company_id: string | null;
  kind: string;
  status: string;
  amount_cents: number;
  payload: unknown;
  subscription_tier: string | null;
};

function parsePayload(payload: unknown): Record<string, unknown> {
  if (typeof payload === "string") return JSON.parse(payload) as Record<string, unknown>;
  return (payload ?? {}) as Record<string, unknown>;
}

function asOrder(row: Record<string, unknown>): OrderRow {
  return {
    id: String(row.id),
    customer_id: String(row.customer_id),
    company_id: row.company_id ? String(row.company_id) : null,
    kind: String(row.kind ?? ""),
    status: String(row.status ?? ""),
    amount_cents: Number(row.amount_cents ?? 0),
    payload: row.payload,
    subscription_tier: row.subscription_tier ? String(row.subscription_tier) : null,
  };
}

function activeSub(rows: Record<string, unknown>[], kind: string) {
  return rows.find((row) => row.product_kind === kind && ["active", "cancel_at_period_end", "past_due", "pending"].includes(String(row.status))) ?? null;
}

export async function fulfillPaidOrder(orderId: string, customerId: string): Promise<boolean> {
  const stored = await getOrder(orderId);
  if (!stored || stored.customer_id !== customerId) return false;
  const order = asOrder(stored);
  if (order.kind === "registration" || !order.kind) {
    const ok = await markPaidAndQueue(orderId, customerId);
    if (ok) {
      await recordOfflineConversion(orderId);
      await recordRegistrationAddons(orderId);
      await startDeferredSubscriptions(orderId);
      await notifyCustomer(customerId, { kind: "order_confirmation", orderId, amountLabel: `R${(order.amount_cents / 100).toFixed(2)}` });
      await notifyCustomer(customerId, { kind: "receipt", reference: orderId.slice(0, 8), amountLabel: `R${(order.amount_cents / 100).toFixed(2)}` });
    }
    return ok;
  }
  const payment = await latestPayment(orderId);
  if (!payment) return false;
  if (payment.status === "paid" || order.status !== "awaiting_payment") {
    if (payment.status === "paid") await startDeferredSubscriptions(orderId);
    return payment.status === "paid" || order.status !== "awaiting_payment";
  }
  const verified = await getPaymentProvider().verify(String(payment.provider_reference), order.amount_cents);
  if (verified.status !== "paid") return false;
  const claimed = await claimPaymentPaid(String(payment.id), {
    raw_event_key: verified.eventKey,
    authorization_code: verified.authorizationCode ?? "",
    customer_email: verified.customerEmail || payment.customer_email || "",
  });
  if (!claimed) return true;
  await putOrder({ ...stored, id: orderId, status: "paid" });
  await addEvent(orderId, "paid", "Payment verified");
  await audit(orderId, "system", "payment_verified", verified.reference);
  await applyPaidOrder(order);
  await startDeferredSubscriptions(orderId);
  await notifyCustomer(customerId, { kind: "order_confirmation", orderId, amountLabel: `R${(order.amount_cents / 100).toFixed(2)}` });
  await notifyCustomer(customerId, { kind: "receipt", reference: String(payment.provider_reference), amountLabel: `R${(order.amount_cents / 100).toFixed(2)}` });
  return true;
}

async function applyPaidOrder(order: OrderRow): Promise<void> {
  const payload = parsePayload(order.payload);
  const companyId = order.company_id;
  if (!companyId) return;
  const subs = await listSubscriptionsByCompany(companyId);
  if (order.kind === "subscription") {
    const tier: SubscriptionTier = order.subscription_tier === "plus" || payload.tier === "plus" ? "plus" : "base";
    const existing = activeSub(subs, "compliance");
    if (!existing) {
      await putSubscription({
        id: randomUUID(),
        customer_id: order.customer_id,
        company_id: companyId,
        status: "active",
        price_cents: pricing.tiers[tier].annualZar * 100,
        tier,
        entitlements: entitlementsFor(tier),
        product_code: productForTier(tier).code,
        product_kind: "compliance",
        current_period_end: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      });
    } else {
      await putSubscription({
        ...existing,
        id: String(existing.id),
        status: "active",
        tier,
        price_cents: pricing.tiers[tier].annualZar * 100,
        entitlements: entitlementsFor(tier),
        product_code: productForTier(tier).code,
      });
    }
  }
  if (order.kind === "upgrade") {
    for (const row of subs) {
      if (row.product_kind === "compliance" && ["active", "cancel_at_period_end", "past_due"].includes(String(row.status))) {
        await putSubscription({
          ...row,
          id: String(row.id),
          tier: "plus",
          price_cents: pricing.tiers.plus.annualZar * 100,
          entitlements: entitlementsFor("plus"),
          product_code: productForTier("plus").code,
          upgraded_at: new Date().toISOString(),
          status: "active",
        });
      }
    }
  }
  if (order.kind === "addon") {
    const domainName = String(payload.domain ?? "");
    const mailbox = String(payload.mailbox ?? "hello");
    const emailUsers = Number(payload.emailUsers ?? 0);
    if (domainName) {
      const domainId = randomUUID();
      await putDomain({
        id: domainId,
        customer_id: order.customer_id,
        company_id: companyId,
        domain_name: domainName,
        status: "requested",
        registrant_name: String(payload.registrant ?? "Customer"),
      });
      if (emailUsers > 0) {
        await putMailbox({
          id: randomUUID(),
          domain_id: domainId,
          local_part: mailbox,
          display_name: String(payload.registrant ?? "Customer"),
          status: "requested",
        });
      }
    }
    if (payload.domainPlan) await ensureLocalAddon(order, companyId, "domain", pricing.email.domainAnnualZar * 100, 1);
    if (emailUsers > 0) await ensureLocalAddon(order, companyId, "email", pricing.email.perUserMonthlyZar * 100, emailUsers);
  }
}

async function recordRegistrationAddons(orderId: string): Promise<void> {
  const stored = await getOrder(orderId);
  if (!stored?.company_id) return;
  const order = asOrder(stored);
  const payload = parsePayload(order.payload);
  if (payload.domain) await ensureLocalAddon(order, String(stored.company_id), "domain", pricing.email.domainAnnualZar * 100, 1);
  const emailUsers = Number(payload.emailUsers ?? 0);
  if (emailUsers > 0) await ensureLocalAddon(order, String(stored.company_id), "email", pricing.email.perUserMonthlyZar * 100, emailUsers);
}

async function ensureLocalAddon(order: OrderRow, companyId: string, kind: "domain" | "email", priceCents: number, quantity: number): Promise<void> {
  const existing = activeSub(await listSubscriptionsByCompany(companyId), kind);
  if (existing) return;
  const days = kind === "email" ? 30 : 365;
  await putSubscription({
    id: randomUUID(),
    customer_id: order.customer_id,
    company_id: companyId,
    status: "active",
    price_cents: priceCents * quantity,
    tier: "base",
    entitlements: [],
    product_code: kind,
    product_kind: kind,
    quantity,
    current_period_end: new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString(),
  });
}

export async function startDeferredSubscriptions(orderId: string): Promise<void> {
  if (!paystackConfigured()) return;
  const stored = await getOrder(orderId);
  if (!stored?.company_id) return;
  const order = asOrder(stored);
  const payment = await latestPayment(orderId);
  if (!payment || payment.status !== "paid") return;
  if (payment.checkout_mode === "plan") {
    await attachStoredSubscription(String(stored.company_id), String(payment.customer_email ?? ""));
    return;
  }
  if (!payment.authorization_code || !payment.customer_email) return;
  try {
    await syncPaystackPlans();
  } catch (error) {
    await audit(orderId, "system", "paystack_plan_sync_failed", error instanceof Error ? error.message : "plan sync failed");
    return;
  }
  const payload = parsePayload(order.payload);
  const tier = order.subscription_tier === "plus" || payload.tier === "plus" ? "plus" : order.subscription_tier === "base" || payload.tier === "base" ? "base" : null;
  const pay = { authorization_code: String(payment.authorization_code), customer_email: String(payment.customer_email) };
  if (order.kind === "upgrade") {
    await replaceComplianceSubscription(order, pay, "plus");
    return;
  }
  if (tier && (order.kind === "registration" || order.kind === "subscription")) {
    await createDeferred(order, pay, tier, "annually", 1);
  }
  const wantsDomain = Boolean(payload.domain || payload.domainPlan || payload.addDomain);
  const emailUsers = Number(payload.emailUsers ?? 0);
  if (wantsDomain) await createDeferred(order, pay, "domain", "annually", 1);
  if (emailUsers > 0) await createDeferred(order, pay, "email", "monthly", emailUsers);
}

async function replaceComplianceSubscription(
  order: OrderRow,
  payment: { authorization_code: string; customer_email: string },
  tier: SubscriptionTier,
): Promise<void> {
  const current = (await listSubscriptionsByCompany(String(order.company_id))).find((row) => row.product_kind === "compliance");
  if (current?.paystack_subscription_code) {
    await disablePaystackSubscription(String(current.paystack_subscription_code), String(current.paystack_email_token ?? ""));
  }
  await createDeferred(order, payment, tier, "annually", 1);
}

async function createDeferred(
  order: OrderRow,
  payment: { authorization_code: string; customer_email: string },
  code: string,
  interval: "annually" | "monthly",
  quantity: number,
): Promise<void> {
  const kind = code === "domain" || code === "email" ? code : "compliance";
  const local = (await listSubscriptionsByCompany(String(order.company_id))).find((row) => row.product_kind === kind) ?? null;
  if (local?.paystack_subscription_code) return;
  const storedPlan = await planCode(code);
  if (!storedPlan) return;
  try {
    const created = await createPaystackSubscription({
      email: payment.customer_email,
      planCode: storedPlan,
      authorization: payment.authorization_code,
      startDate: nextPeriodStart(interval),
      quantity,
    });
    if (local) {
      await putSubscription({
        ...local,
        id: String(local.id),
        paystack_subscription_code: created.subscriptionCode,
        paystack_email_token: created.emailToken,
        paystack_plan_code: storedPlan,
        quantity,
      });
    }
    await putPaystackSubState({
      subscription_code: created.subscriptionCode,
      email_token: created.emailToken,
      plan_code: storedPlan,
      customer_email: payment.customer_email,
      status: "active",
      quantity,
    });
  } catch (error) {
    await audit(order.id, "system", "paystack_subscription_failed", error instanceof Error ? error.message : "subscription create failed");
  }
}

async function attachStoredSubscription(companyId: string, email: string): Promise<void> {
  const stored = await latestPaystackSubState(email);
  if (!stored) return;
  for (const row of await listSubscriptionsByCompany(companyId)) {
    if (row.product_kind === "compliance" && !row.paystack_subscription_code) {
      await putSubscription({
        ...row,
        id: String(row.id),
        paystack_subscription_code: stored.subscription_code,
        paystack_email_token: stored.email_token,
        paystack_plan_code: stored.plan_code,
        quantity: stored.quantity,
      });
    }
  }
}
