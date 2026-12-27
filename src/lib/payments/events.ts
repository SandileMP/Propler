import { randomUUID } from "node:crypto";
import { sql, sqlOne } from "@/lib/db";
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
  if (!secret.startsWith("sk_test_") || !paystackConfigured()) {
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
  const claimed = await sqlOne<{ event_key: string }>(
    `insert into paystack_events (event_key, event_type, reference) values ($1,$2,$3)
     on conflict (event_key) do nothing returning event_key`,
    [key, event, text(data.reference)],
  );
  if (!claimed) return new Response("ok", { status: 200 });
  try {
    await applyPaystackEvent(event, data);
  } catch (error) {
    await sql("delete from paystack_events where event_key = $1", [key]);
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
  }
}

async function applyChargeSuccess(data: Record<string, unknown>): Promise<void> {
  const reference = text(data.reference);
  if (!reference) return;
  const payment = await sqlOne<{ order_id: string; customer_id: string; amount_cents: number; status: string }>(
    `select p.order_id, o.customer_id, p.amount_cents, p.status
     from payments p join orders o on o.id = p.order_id
     where p.provider_reference = $1`,
    [reference],
  );
  if (payment) {
    if (payment.status === "paid") return;
    const verified = await new PaystackPaymentProvider().verify(reference, payment.amount_cents);
    if (verified.status !== "paid") throw new Error("Paystack verify did not confirm the charge");
    const ok = await fulfillPaidOrder(payment.order_id, payment.customer_id);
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
  const planCode = text(nested(data, "plan").plan_code);
  const email = text(nested(data, "customer").email);
  const local = subscriptionCode
    ? await sqlOne<{ id: string; customer_id: string; company_id: string; status: string; price_cents: number; quantity: number }>(
        "select id, customer_id, company_id, status, price_cents, quantity from subscriptions where paystack_subscription_code = $1",
        [subscriptionCode],
      )
    : email && planCode
      ? await sqlOne<{ id: string; customer_id: string; company_id: string; status: string; price_cents: number; quantity: number }>(
          `select s.id, s.customer_id, s.company_id, s.status, s.price_cents, s.quantity
           from subscriptions s join customers c on c.id = s.customer_id
           where c.email = $1 and s.paystack_plan_code = $2
           order by s.created_at desc limit 1`,
          [email, planCode],
        )
      : null;
  if (!local) return;
  const verified = await new PaystackPaymentProvider().verify(reference, amount);
  if (verified.status !== "paid") throw new Error("Renewal verify did not confirm the charge");
  const next = applyLifecycle(local.status, "charge.success");
  await sql("update subscriptions set status = $2 where id = $1", [local.id, next]);
  const existing = await sqlOne<{ id: string }>("select id from payments where provider_reference = $1", [reference]);
  if (existing) return;
  const orderId = randomUUID();
  await sql(
    `insert into orders (id, customer_id, company_id, kind, status, amount_cents, fee_lines, payload)
     values ($1,$2,$3,'renewal','paid',$4,'[]'::jsonb,'{}'::jsonb)`,
    [orderId, local.customer_id, local.company_id, amount],
  );
  await sql(
    `insert into payments (id, order_id, provider, provider_reference, status, amount_cents, raw_event_key, customer_email)
     values ($1,$2,'paystack',$3,'paid',$4,$5,$6)`,
    [randomUUID(), orderId, reference, amount, verified.eventKey, email],
  );
}

async function applySubscriptionCreate(data: Record<string, unknown>): Promise<void> {
  const code = text(data.subscription_code);
  if (!code) return;
  const email = text(nested(data, "customer").email);
  const plan = text(nested(data, "plan").plan_code) || text(data.plan_code);
  const token = text(data.email_token);
  const quantity = Number(data.quantity ?? 1) || 1;
  const status = text(data.status) || "active";
  await sql(
    `insert into paystack_subscription_state (subscription_code, email_token, plan_code, customer_email, status, quantity)
     values ($1,$2,$3,$4,$5,$6)
     on conflict (subscription_code) do update set email_token = excluded.email_token, plan_code = excluded.plan_code, customer_email = excluded.customer_email, status = excluded.status, quantity = excluded.quantity, updated_at = now()`,
    [code, token, plan, email, status, quantity],
  );
  const local = await sqlOne<{ id: string; status: string }>(
    `select s.id, s.status from subscriptions s
     join customers c on c.id = s.customer_id
     where (s.paystack_subscription_code = $1 or (s.paystack_subscription_code = '' and c.email = $2 and (s.paystack_plan_code = $3 or s.paystack_plan_code = '')))
     order by s.created_at desc limit 1`,
    [code, email, plan],
  );
  if (!local) return;
  const paid = await sqlOne<{ id: string }>(
    `select p.id from payments p join orders o on o.id = p.order_id
     join subscriptions s on s.customer_id = o.customer_id
     where s.id = $1 and p.status = 'paid' limit 1`,
    [local.id],
  );
  const next = paid ? applyLifecycle(local.status === "pending" ? "pending" : local.status, "subscription.create") : local.status === "active" ? "active" : "pending";
  await sql(
    `update subscriptions set paystack_subscription_code = $2, paystack_email_token = $3, paystack_plan_code = $4, quantity = $5, status = $6 where id = $1`,
    [local.id, code, token, plan, quantity, next],
  );
}

async function applySubscriptionLifecycle(event: string, data: Record<string, unknown>): Promise<void> {
  const subscription = nested(data, "subscription");
  const code = text(data.subscription_code) || text(subscription.subscription_code);
  if (!code) return;
  const local = await sqlOne<{ id: string; status: string; customer_id: string; tier: string }>(
    "select id, status, customer_id, tier from subscriptions where paystack_subscription_code = $1",
    [code],
  );
  if (!local) return;
  if (event === "invoice.update" && text(data.status) !== "success" && data.paid !== true) return;
  const next = applyLifecycle(local.status, event === "invoice.update" ? "charge.success" : event);
  await sql("update subscriptions set status = $2 where id = $1", [local.id, next]);
  if (next === "past_due") {
    await notifyCustomer(local.customer_id, { kind: "dunning", subscription: local.tier === "plus" ? "Plus" : "Base" });
  }
  await sql(
    "update paystack_subscription_state set status = $2, updated_at = now() where subscription_code = $1",
    [code, next],
  );
}
