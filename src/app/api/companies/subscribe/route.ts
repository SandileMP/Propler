import { randomUUID } from "node:crypto";
import { productForTier } from "@/config/catalogue";
import { tierPrice, type SubscriptionTier } from "@/config/pricing";
import { csrfFailure } from "@/lib/csrf";
import { getCompany, getSubscription, putSubscription, writeAuditRow } from "@/lib/data";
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
  const company = companyId ? await getCompany(companyId) : null;
  if (!company || company.customer_id !== session.customer.id || form.get("renewal") !== "yes") {
    return new Response("Not found", { status: 404 });
  }
  const current = await activeSubscription(companyId);
  if (paystackConfigured()) {
    if (current?.tier === "plus" && tier === "base") {
      const row = await getSubscription(current.id);
      if (row) await putSubscription({ ...row, id: current.id, status: "cancel_at_period_end" });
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
    const row = await getSubscription(current.id);
    if (row) {
      await putSubscription({
        ...row,
        id: current.id,
        tier: "plus",
        price_cents: tierPrice("plus") * 100,
        entitlements: entitlementsFor("plus"),
        product_code: productForTier("plus").code,
        upgraded_at: new Date().toISOString(),
      });
    }
    await writeAuditRow({
      id: randomUUID(),
      actor_sub: session.viewer.sub,
      action: "subscription_upgrade",
      detail: `Base to Plus. Sample difference ${difference} cents. Paystack keys are absent.`,
    });
    return Response.redirect(new URL("/app/billing", request.url), 303);
  }
  if (current?.tier === "plus" && tier === "base") {
    const row = await getSubscription(current.id);
    if (row) await putSubscription({ ...row, id: current.id, status: "cancel_at_period_end" });
    return Response.redirect(new URL("/app/billing", request.url), 303);
  }
  if (!current) {
    await putSubscription({
      id: randomUUID(),
      customer_id: session.customer.id,
      company_id: companyId,
      status: "active",
      price_cents: tierPrice(tier) * 100,
      tier,
      entitlements: entitlementsFor(tier),
      product_code: productForTier(tier).code,
      product_kind: "compliance",
    });
  }
  return Response.redirect(new URL("/app/billing", request.url), 303);
}
