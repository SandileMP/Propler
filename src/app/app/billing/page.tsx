import { SignInGate } from "@/components/SignInGate";
import { pricing } from "@/config/pricing";
import { sql } from "@/lib/db";
import { formatDate, rand } from "@/lib/format";
import { dunningMessage } from "@/lib/payments/dunning";
import { paystackConfigured, paystackManageLink } from "@/lib/payments/paystack";
import { refreshPaystackSubscriptions } from "@/lib/payments/refresh";
import { requireCustomer } from "@/lib/require-customer";
import { H1, H2 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function BillingPage() {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  await refreshPaystackSubscriptions(session.customer.id, session.customer.email).catch(() => undefined);
  const payments = await sql<{ id: string; status: string; amount_cents: number; provider_reference: string; created_at: string; provider: string; kind: string }>(
    `select p.id, p.status, p.amount_cents, p.provider_reference, p.created_at, p.provider, o.kind
     from payments p join orders o on o.id = p.order_id
     where o.customer_id = $1 order by p.created_at desc`,
    [session.customer.id],
  );
  const subs = await sql<{ id: string; company_id: string; status: string; price_cents: number; tier: string; product_kind: string; quantity: number; paystack_subscription_code: string; current_period_end: string | null }>(
    "select id, company_id, status, price_cents, tier, product_kind, quantity, paystack_subscription_code, current_period_end from subscriptions where customer_id = $1 order by created_at desc",
    [session.customer.id],
  );
  const manageLinks = new Map<string, string>();
  if (paystackConfigured()) {
    for (const sub of subs) {
      if (!sub.paystack_subscription_code) continue;
      const link = await paystackManageLink(sub.paystack_subscription_code).catch(() => null);
      if (link) manageLinks.set(sub.id, link);
    }
  }
  return (
    <div className="wrap">
      <H1>Billing</H1>
      <p>Prices come from the catalogue. {pricing.pricesProvisional ? "Displayed prices are provisional." : ""} Public checkout stays closed until launch.</p>
      <H2>Invoices</H2>
      {payments.length === 0 ? <p>No invoices yet.</p> : (
        <ul>
          {payments.map((payment) => (
            <li key={payment.id}>
              Invoice {payment.provider_reference} · {payment.kind} · {payment.status} · {rand(payment.amount_cents / 100)} · {payment.provider} · {formatDate(payment.created_at)}
            </li>
          ))}
        </ul>
      )}
      <H2>Subscriptions</H2>
      {subs.length === 0 ? <p>No subscriptions yet.</p> : null}
      <ul>
        {subs.map((sub) => {
          const notice = dunningMessage(sub.status);
          const manage = manageLinks.get(sub.id);
          return (
            <li key={sub.id}>
              <p>
                {labelFor(sub)} · {sub.status} · {rand(sub.price_cents / 100)}{sub.product_kind === "email" ? " per user" : ""}{sub.quantity > 1 ? ` · ${sub.quantity} seats` : ""}
                {sub.current_period_end ? ` · period ends ${formatDate(sub.current_period_end)}` : ""}
              </p>
              {notice ? <p className="note">{notice}</p> : null}
              {manage ? <p><a href={manage}>Update card on Paystack</a></p> : null}
              {sub.product_kind === "compliance" && sub.tier === "base" && (sub.status === "active" || sub.status === "past_due") ? (
                <p><a href={`/app/companies/${sub.company_id}/subscribe`}>Change Base or Plus</a></p>
              ) : null}
              {sub.status === "active" || sub.status === "past_due" ? (
                <form method="post" action="/api/subscription/cancel">
                  <input type="hidden" name="subscription_id" value={sub.id} />
                  <button className="primary" type="submit">Cancel at period end</button>
                </form>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function labelFor(sub: { product_kind: string; tier: string }): string {
  if (sub.product_kind === "domain") return "Domain";
  if (sub.product_kind === "email") return "Business email";
  return sub.tier === "plus" ? "Plus" : "Base";
}
