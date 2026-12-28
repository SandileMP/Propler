import { Forbidden, SignInGate } from "@/components/SignInGate";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { listPayments, listSubscriptions } from "@/lib/data";
import { rand } from "@/lib/format";
import { canApproveRefund } from "@/lib/roles";
import { H1, H2 } from "@/components/Heading";

export const dynamic = "force-dynamic";

function text(value: unknown): string {
  return value == null ? "" : String(value);
}

export default async function AdminPaymentsPage() {
  const staff = await requireStaff();
  if (!(await getViewer()).verified) return <SignInGate />;
  if (!staff) return <Forbidden />;
  const rows = await listPayments(100);
  const subs = await listSubscriptions(100);
  return (
    <div className="wrap">
      <H1>Payments</H1>
      <ul>
        {rows.map((row) => {
          const status = text(row.status);
          const amountCents = Number(row.amount_cents ?? 0);
          return (
            <li key={text(row.id)}>
              {status} · {rand(amountCents / 100)} · {text(row.provider)} · {text(row.provider_reference)}
              {canApproveRefund(staff.role) && status === "paid" ? (
                <form method="post" action="/api/admin/refund">
                  <input type="hidden" name="payment_id" value={text(row.id)} />
                  <button className="primary" type="submit">Record sample refund</button>
                </form>
              ) : null}
            </li>
          );
        })}
      </ul>
      <H2>Subscriptions</H2>
      <ul>
        {subs.map((sub) => {
          const quantity = Number(sub.quantity ?? 1);
          return (
            <li key={text(sub.id)}>
              {text(sub.product_kind)} · {text(sub.tier)} · {text(sub.status)} · {quantity} seat{quantity === 1 ? "" : "s"}
              {text(sub.paystack_subscription_code) ? ` · ${text(sub.paystack_subscription_code)}` : ""}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
