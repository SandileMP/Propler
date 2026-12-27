import { randomUUID } from "node:crypto";
import { productForTier } from "@/config/catalogue";
import { tierPrice, type SubscriptionTier } from "@/config/pricing";
import { csrfFailure } from "@/lib/csrf";
import { sql, sqlOne } from "@/lib/db";
import { paystackConfigured } from "@/lib/payments";
import { createPendingOrder, upgradeDifferenceCents } from "@/lib/payments/orders";
import { requireCustomer } from "@/lib/require-customer";
import { activeSubscription, entitlementsFor } from "@/lib/subscriptions";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const session = await requireCustomer();
  if (!session) return new Response("Sign in required", { status: 401 });
  const form = await request.formData();
  const companyId = String(form.get("company_id") ?? "");
  const tier: SubscriptionTier = form.get("tier") === "plus" ? "plus" : "base";
  const company = await sqlOne<{ id: string }>("select id from companies where id = $1 and customer_id = $2", [companyId, session.customer.id]);
  if (!company || form.get("renewal") !== "yes") return new Response("Not found", { status: 404 });
  const current = await activeSubscription(companyId);
  if (paystackConfigured()) {
    if (current?.tier === "plus" && tier === "base") {
      await sql("update subscriptions set status = 'cancel_at_period_end' where id = $1", [current.id]);
      return Response.redirect(new URL("/app/billing", request.url), 303);
    }
    const upgrade = current?.tier === "base" && tier === "plus";
    const orderId = await createPendingOrder({
      customerId: session.customer.id,
      companyId,
      email: session.customer.email,
      kind: upgrade ? "upgrade" : "subscription",
      amountCents: upgrade ? upgradeDifferenceCents() : tierPrice(tier) * 100,
      payload: { tier, companyId },
      tier,
    });
    return Response.redirect(new URL(`/start/pay/${orderId}`, request.url), 303);
  }
  if (current?.tier === "base" && tier === "plus") {
    const difference = upgradeDifferenceCents();
    await sql(
      `update subscriptions set tier = 'plus', price_cents = $2, entitlements = $3::jsonb, product_code = $4, upgraded_at = now() where id = $1`,
      [current.id, tierPrice("plus") * 100, JSON.stringify(entitlementsFor("plus")), productForTier("plus").code],
    );
    await sql(
      `insert into audit_events (id, actor_sub, action, detail) values ($1, $2, 'subscription_upgrade', $3)`,
      [randomUUID(), session.viewer.sub, `Base to Plus. Sample difference ${difference} cents. Paystack keys are absent.`],
    );
    return Response.redirect(new URL("/app/billing", request.url), 303);
  }
  if (current?.tier === "plus" && tier === "base") {
    await sql("update subscriptions set status = 'cancel_at_period_end' where id = $1", [current.id]);
    return Response.redirect(new URL("/app/billing", request.url), 303);
  }
  if (!current) {
    await sql(
      `insert into subscriptions (id, customer_id, company_id, status, price_cents, tier, entitlements, product_code)
       values ($1,$2,$3,'active',$4,$5,$6::jsonb,$7)`,
      [randomUUID(), session.customer.id, companyId, tierPrice(tier) * 100, tier, JSON.stringify(entitlementsFor(tier)), productForTier(tier).code],
    );
  }
  return Response.redirect(new URL("/app/billing", request.url), 303);
}
