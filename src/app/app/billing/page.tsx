import { SignInGate } from "@/components/SignInGate";
import { checkoutEnabled } from "@/config/launch";
import { pricing } from "@/config/pricing";
import { latestPayment, listOrdersByCustomer, listSubscriptionsByCustomer } from "@/lib/data";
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
  const orders = await listOrdersByCustomer(session.customer.id);
  const payments = [];
  for (const order of orders) {
    const payment = await latestPayment(String(order.id));
    if (!payment) continue;
    payments.push({
      id: String(payment.id),
      status: String(payment.status ?? ""),
      amount_cents: Number(payment.amount_cents ?? 0),
      provider_reference: String(payment.provider_reference ?? ""),
      created_at: String(payment.created_at ?? ""),
      provider: String(payment.provider ?? ""),
      kind: String(order.kind ?? ""),
    });
  }
  payments.sort((a, b) => b.created_at.localeCompare(a.created_at));
  const subs = await listSubscriptionsByCustomer(session.customer.id);
  const manageLinks = new Map<string, string>();
  if (paystackConfigured()) {
    for (const sub of subs) {
      const code = String(sub.paystack_subscription_code ?? "");
      if (!code) continue;
      const link = await paystackManageLink(code).catch(() => null);
      if (link) manageLinks.set(String(sub.id), link);
    }
  }
  return (
    <div className="wrap">
      <H1>Billing</H1>
      <p>Prices come from the catalogue. {pricing.pricesProvisional ? "Prices shown are launch pricing." : ""} {checkoutEnabled() ? "Payment is taken through Paystack." : "Public checkout stays closed until launch."}</p>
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
          const status = String(sub.status ?? "");
          const productKind = String(sub.product_kind ?? "");
          const tier = String(sub.tier ?? "");
          const quantity = Number(sub.quantity ?? 0);
          const periodEnd = sub.current_period_end ? String(sub.current_period_end) : "";
          const notice = dunningMessage(status);
          const manage = manageLinks.get(String(sub.id));
          return (
            <li key={String(sub.id)}>
              <p>
                {labelFor({ product_kind: productKind, tier })} · {status} · {rand(Number(sub.price_cents ?? 0) / 100)}{productKind === "email" ? " per user" : ""}{quantity > 1 ? ` · ${quantity} seats` : ""}
                {periodEnd ? ` · period ends ${formatDate(periodEnd)}` : ""}
              </p>
              {notice ? <p className="note">{notice}</p> : null}
              {manage ? <p><a href={manage}>Update card on Paystack</a></p> : null}
              {productKind === "compliance" && tier === "base" && (status === "active" || status === "past_due") ? (
                <p><a href={`/app/companies/${String(sub.company_id)}/subscribe`}>Change Base or Plus</a></p>
              ) : null}
              {status === "active" || status === "past_due" ? (
                <form method="post" action="/api/subscription/cancel">
                  <input type="hidden" name="subscription_id" value={String(sub.id)} />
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
