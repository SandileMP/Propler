import { randomUUID } from "node:crypto";
import { productForTier } from "@/config/catalogue";
import { pricing, type SubscriptionTier } from "@/config/pricing";
import { addEvent, audit } from "@/lib/checkout";
import { sql, sqlOne } from "@/lib/db";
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

export async function fulfillPaidOrder(orderId: string, customerId: string): Promise<boolean> {
  const order = await sqlOne<OrderRow>(
    "select id, customer_id, company_id, kind, status, amount_cents, payload, subscription_tier from orders where id = $1",
    [orderId],
  );
  if (!order || order.customer_id !== customerId) return false;
  if (order.kind === "registration" || !order.kind) {
    const ok = await markPaidAndQueue(orderId, customerId);
    if (ok) {
      await recordRegistrationAddons(orderId);
      await startDeferredSubscriptions(orderId);
      await notifyCustomer(customerId, { kind: "order_confirmation", orderId, amountLabel: `R${(order.amount_cents / 100).toFixed(2)}` });
      await notifyCustomer(customerId, { kind: "receipt", reference: orderId.slice(0, 8), amountLabel: `R${(order.amount_cents / 100).toFixed(2)}` });
    }
    return ok;
  }
  const payment = await sqlOne<{ id: string; provider_reference: string; status: string; checkout_mode: string }>(
    "select id, provider_reference, status, checkout_mode from payments where order_id = $1 order by created_at desc limit 1",
    [orderId],
  );
  if (!payment) return false;
  if (payment.status === "paid" || order.status !== "awaiting_payment") {
    if (payment.status === "paid") await startDeferredSubscriptions(orderId);
    return payment.status === "paid" || order.status !== "awaiting_payment";
  }
  const verified = await getPaymentProvider().verify(payment.provider_reference, order.amount_cents);
  if (verified.status !== "paid") return false;
  const claimed = await sqlOne<{ id: string }>(
    `update payments set status = 'paid', raw_event_key = $2, authorization_code = $3,
       customer_email = coalesce(nullif($4, ''), customer_email), updated_at = now()
     where id = $1 and status = 'pending' returning id`,
    [payment.id, verified.eventKey, verified.authorizationCode ?? "", verified.customerEmail ?? ""],
  );
  if (!claimed) return true;
  await sql("update orders set status = 'paid', updated_at = now() where id = $1 and status = 'awaiting_payment'", [orderId]);
  await addEvent(orderId, "paid", "Payment verified");
  await audit(orderId, "system", "payment_verified", verified.reference);
  await applyPaidOrder(order);
  await startDeferredSubscriptions(orderId);
  await notifyCustomer(customerId, { kind: "order_confirmation", orderId, amountLabel: `R${(order.amount_cents / 100).toFixed(2)}` });
  await notifyCustomer(customerId, { kind: "receipt", reference: payment.provider_reference, amountLabel: `R${(order.amount_cents / 100).toFixed(2)}` });
  return true;
}

async function applyPaidOrder(order: OrderRow): Promise<void> {
  const payload = parsePayload(order.payload);
  const companyId = order.company_id;
  if (!companyId) return;
  if (order.kind === "subscription") {
    const tier: SubscriptionTier = order.subscription_tier === "plus" || payload.tier === "plus" ? "plus" : "base";
    const existing = await sqlOne<{ id: string }>(
      "select id from subscriptions where company_id = $1 and product_kind = 'compliance' and status in ('active','cancel_at_period_end','past_due','pending') order by created_at desc limit 1",
      [companyId],
    );
    if (!existing) {
      await sql(
        `insert into subscriptions (id, customer_id, company_id, status, price_cents, tier, entitlements, product_code, product_kind, current_period_end)
         values ($1,$2,$3,'active',$4,$5,$6::jsonb,$7,'compliance', now() + interval '1 year')`,
        [randomUUID(), order.customer_id, companyId, pricing.tiers[tier].annualZar * 100, tier, JSON.stringify(entitlementsFor(tier)), productForTier(tier).code],
      );
    } else {
      await sql("update subscriptions set status = 'active', tier = $2, price_cents = $3, entitlements = $4::jsonb, product_code = $5 where id = $1", [
        existing.id,
        tier,
        pricing.tiers[tier].annualZar * 100,
        JSON.stringify(entitlementsFor(tier)),
        productForTier(tier).code,
      ]);
    }
  }
  if (order.kind === "upgrade") {
    await sql(
      `update subscriptions set tier = 'plus', price_cents = $2, entitlements = $3::jsonb, product_code = $4, upgraded_at = now(), status = 'active'
       where company_id = $1 and product_kind = 'compliance' and status in ('active','cancel_at_period_end','past_due')`,
      [companyId, pricing.tiers.plus.annualZar * 100, JSON.stringify(entitlementsFor("plus")), productForTier("plus").code],
    );
  }
  if (order.kind === "addon") {
    const domainName = String(payload.domain ?? "");
    const mailbox = String(payload.mailbox ?? "hello");
    const emailUsers = Number(payload.emailUsers ?? 0);
    if (domainName) {
      const domainId = randomUUID();
      await sql(
        `insert into domains (id, customer_id, company_id, domain_name, status, registrant_name)
         values ($1,$2,$3,$4,'requested',$5)`,
        [domainId, order.customer_id, companyId, domainName, String(payload.registrant ?? "Customer")],
      );
      if (emailUsers > 0) {
        await sql(
          `insert into mailboxes (id, domain_id, local_part, display_name, status) values ($1,$2,$3,$4,'requested')`,
          [randomUUID(), domainId, mailbox, String(payload.registrant ?? "Customer")],
        );
      }
    }
    if (payload.domainPlan) {
      await ensureLocalAddon(order, companyId, "domain", pricing.email.domainAnnualZar * 100, 1);
    }
    if (emailUsers > 0) {
      await ensureLocalAddon(order, companyId, "email", pricing.email.perUserMonthlyZar * 100, emailUsers);
    }
  }
}

async function recordRegistrationAddons(orderId: string): Promise<void> {
  const order = await sqlOne<OrderRow>(
    "select id, customer_id, company_id, kind, status, amount_cents, payload, subscription_tier from orders where id = $1",
    [orderId],
  );
  if (!order?.company_id) return;
  const payload = parsePayload(order.payload);
  if (payload.domain) await ensureLocalAddon(order, order.company_id, "domain", pricing.email.domainAnnualZar * 100, 1);
  const emailUsers = Number(payload.emailUsers ?? 0);
  if (emailUsers > 0) await ensureLocalAddon(order, order.company_id, "email", pricing.email.perUserMonthlyZar * 100, emailUsers);
}

async function ensureLocalAddon(order: OrderRow, companyId: string, kind: "domain" | "email", priceCents: number, quantity: number): Promise<void> {
  const existing = await sqlOne<{ id: string }>(
    "select id from subscriptions where company_id = $1 and product_kind = $2 and status in ('active','cancel_at_period_end','past_due','pending') limit 1",
    [companyId, kind],
  );
  if (existing) return;
  await sql(
    `insert into subscriptions (id, customer_id, company_id, status, price_cents, tier, entitlements, product_code, product_kind, quantity, current_period_end)
     values ($1,$2,$3,'active',$4,'base','[]'::jsonb,$5,$6,$7, now() + ($8 || ' days')::interval)`,
    [randomUUID(), order.customer_id, companyId, priceCents * quantity, kind, kind, quantity, kind === "email" ? "30" : "365"],
  );
}

export async function startDeferredSubscriptions(orderId: string): Promise<void> {
  if (!paystackConfigured()) return;
  const order = await sqlOne<OrderRow>(
    "select id, customer_id, company_id, kind, status, amount_cents, payload, subscription_tier from orders where id = $1",
    [orderId],
  );
  if (!order?.company_id) return;
  const payment = await sqlOne<{ status: string; authorization_code: string; customer_email: string; checkout_mode: string }>(
    "select status, authorization_code, customer_email, checkout_mode from payments where order_id = $1 order by created_at desc limit 1",
    [orderId],
  );
  if (!payment || payment.status !== "paid") return;
  if (payment.checkout_mode === "plan") {
    await attachStoredSubscription(order.company_id, payment.customer_email);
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
  if (order.kind === "upgrade") {
    await replaceComplianceSubscription(order, payment, "plus");
    return;
  }
  if (tier && (order.kind === "registration" || order.kind === "subscription")) {
    await createDeferred(order, payment, tier, "annually", 1);
  }
  const wantsDomain = Boolean(payload.domain || payload.domainPlan || payload.addDomain);
  const emailUsers = Number(payload.emailUsers ?? 0);
  if (wantsDomain) await createDeferred(order, payment, "domain", "annually", 1);
  if (emailUsers > 0) await createDeferred(order, payment, "email", "monthly", emailUsers);
}

async function replaceComplianceSubscription(
  order: OrderRow,
  payment: { authorization_code: string; customer_email: string },
  tier: SubscriptionTier,
): Promise<void> {
  const current = await sqlOne<{ id: string; paystack_subscription_code: string; paystack_email_token: string }>(
    "select id, paystack_subscription_code, paystack_email_token from subscriptions where company_id = $1 and product_kind = 'compliance' order by created_at desc limit 1",
    [order.company_id],
  );
  if (current?.paystack_subscription_code) {
    await disablePaystackSubscription(current.paystack_subscription_code, current.paystack_email_token);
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
  const local = await sqlOne<{ id: string; paystack_subscription_code: string }>(
    "select id, paystack_subscription_code from subscriptions where company_id = $1 and product_kind = $2 order by created_at desc limit 1",
    [order.company_id, kind],
  );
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
      await sql(
        `update subscriptions set paystack_subscription_code = $2, paystack_email_token = $3, paystack_plan_code = $4, quantity = $5 where id = $1`,
        [local.id, created.subscriptionCode, created.emailToken, storedPlan, quantity],
      );
    }
    await sql(
      `insert into paystack_subscription_state (subscription_code, email_token, plan_code, customer_email, status, quantity)
       values ($1,$2,$3,$4,'active',$5)
       on conflict (subscription_code) do update set email_token = excluded.email_token, plan_code = excluded.plan_code, status = excluded.status, quantity = excluded.quantity, updated_at = now()`,
      [created.subscriptionCode, created.emailToken, storedPlan, payment.customer_email, quantity],
    );
  } catch (error) {
    await audit(order.id, "system", "paystack_subscription_failed", error instanceof Error ? error.message : "subscription create failed");
  }
}

async function attachStoredSubscription(companyId: string, email: string): Promise<void> {
  const stored = await sqlOne<{ subscription_code: string; email_token: string; plan_code: string; quantity: number }>(
    "select subscription_code, email_token, plan_code, quantity from paystack_subscription_state where customer_email = $1 order by updated_at desc limit 1",
    [email],
  );
  if (!stored) return;
  await sql(
    `update subscriptions set paystack_subscription_code = $2, paystack_email_token = $3, paystack_plan_code = $4, quantity = $5
     where company_id = $1 and product_kind = 'compliance' and paystack_subscription_code = ''`,
    [companyId, stored.subscription_code, stored.email_token, stored.plan_code, stored.quantity],
  );
}
