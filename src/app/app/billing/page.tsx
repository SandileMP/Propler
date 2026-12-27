import { SignInGate } from "@/components/SignInGate";
import { sql } from "@/lib/db";
import { formatDate, rand } from "@/lib/format";
import { refreshPaystackSubscriptions } from "@/lib/payments/refresh";
import { requireCustomer } from "@/lib/require-customer";
import { H1, H2 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function BillingPage() {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  await refreshPaystackSubscriptions(session.customer.id, session.customer.email).catch(() => undefined);
  const payments = await sql<{ status: string; amount_cents: number; provider_reference: string; created_at: string; provider: string }>(
    `select p.status, p.amount_cents, p.provider_reference, p.created_at, p.provider
     from payments p join orders o on o.id = p.order_id
     where o.customer_id = $1 order by p.created_at desc`,
    [session.customer.id],
  );
  const subs = await sql<{ status: string; price_cents: number; tier: string; product_kind: string; quantity: number }>(
    "select status, price_cents, tier, product_kind, quantity from subscriptions where customer_id = $1 order by created_at desc",
    [session.customer.id],
  );
  return (
    <div className="wrap">
      <H1>Billing</H1>
      <H2>Payments</H2>
      <ul>
        {payments.map((payment) => (
          <li key={payment.provider_reference}>{payment.status} · {rand(payment.amount_cents / 100)} · {payment.provider} · {payment.provider_reference} · {formatDate(payment.created_at)}</li>
        ))}
      </ul>
      <H2>Subscriptions</H2>
      <ul>
        {subs.map((sub) => (
          <li key={`${sub.product_kind}-${sub.tier}-${sub.status}-${sub.quantity}`}>
            {labelFor(sub)} · {sub.status} · {rand(sub.price_cents / 100)}{sub.product_kind === "email" ? " per user" : ""}{sub.quantity > 1 ? ` · ${sub.quantity} seats` : ""}
          </li>
        ))}
      </ul>
      <form method="post" action="/api/subscription/cancel">
        <button className="primary" type="submit">Cancel at period end</button>
      </form>
    </div>
  );
}

function labelFor(sub: { product_kind: string; tier: string }): string {
  if (sub.product_kind === "domain") return "Domain";
  if (sub.product_kind === "email") return "Business email";
  return sub.tier === "plus" ? "Plus" : "Base";
}
