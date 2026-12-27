import { SignInGate } from "@/components/SignInGate";
import { sql } from "@/lib/db";
import { formatDate, rand } from "@/lib/format";
import { requireCustomer } from "@/lib/require-customer";

export const dynamic = "force-dynamic";

export default async function BillingPage() {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const payments = await sql<{ status: string; amount_cents: number; provider_reference: string; created_at: string }>(
    `select p.status, p.amount_cents, p.provider_reference, p.created_at
     from payments p join orders o on o.id = p.order_id
     where o.customer_id = $1 order by p.created_at desc`,
    [session.customer.id],
  );
  const subs = await sql<{ status: string; price_cents: number; tier: string }>(
    "select status, price_cents, tier from subscriptions where customer_id = $1",
    [session.customer.id],
  );
  return (
    <div className="wrap">
      <h1>Billing</h1>
      <h2>Payments</h2>
      <ul>
        {payments.map((payment) => (
          <li key={payment.provider_reference}>{payment.status} · {rand(payment.amount_cents / 100)} · {payment.provider_reference} · {formatDate(payment.created_at)}</li>
        ))}
      </ul>
      <h2>Subscriptions</h2>
      <ul>
        {subs.map((sub) => <li key={`${sub.tier}-${sub.status}`}>{sub.tier === "plus" ? "Plus" : "Base"} · {sub.status} · {rand(sub.price_cents / 100)} per year</li>)}
      </ul>
      <form method="post" action="/api/subscription/cancel">
        <button className="primary" type="submit">Cancel at period end</button>
      </form>
    </div>
  );
}
