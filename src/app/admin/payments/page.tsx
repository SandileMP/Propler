import { Forbidden, SignInGate } from "@/components/SignInGate";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { sql } from "@/lib/db";
import { rand } from "@/lib/format";
import { canApproveRefund } from "@/lib/roles";
import { H1, H2 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const staff = await requireStaff();
  if (!(await getViewer()).verified) return <SignInGate />;
  if (!staff) return <Forbidden />;
  const rows = await sql<{ id: string; status: string; amount_cents: number; provider_reference: string; provider: string }>(
    "select id, status, amount_cents, provider_reference, provider from payments order by created_at desc limit 100",
  );
  const subs = await sql<{ id: string; status: string; tier: string; product_kind: string; quantity: number; paystack_subscription_code: string }>(
    "select id, status, tier, product_kind, quantity, paystack_subscription_code from subscriptions order by created_at desc limit 100",
  );
  return (
    <div className="wrap">
      <H1>Payments</H1>
      <ul>
        {rows.map((row) => (
          <li key={row.id}>
            {row.status} · {rand(row.amount_cents / 100)} · {row.provider} · {row.provider_reference}
            {canApproveRefund(staff.role) && row.status === "paid" ? (
              <form method="post" action="/api/admin/refund">
                <input type="hidden" name="payment_id" value={row.id} />
                <button className="primary" type="submit">Record sample refund</button>
              </form>
            ) : null}
          </li>
        ))}
      </ul>
      <H2>Subscriptions</H2>
      <ul>
        {subs.map((sub) => (
          <li key={sub.id}>
            {sub.product_kind} · {sub.tier} · {sub.status} · {sub.quantity} seat{sub.quantity === 1 ? "" : "s"}
            {sub.paystack_subscription_code ? ` · ${sub.paystack_subscription_code}` : ""}
          </li>
        ))}
      </ul>
    </div>
  );
}
