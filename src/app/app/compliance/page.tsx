import { SignInGate } from "@/components/SignInGate";
import { sql } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { requireCustomer } from "@/lib/require-customer";
import { H1, H2 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function AppCompliancePage() {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const rows = await sql<{ legal_name: string; title: string; due_on: string; status: string; notes: string }>(
    `select c.legal_name, i.title, i.due_on, i.status, i.notes
     from compliance_items i join companies c on c.id = i.company_id
     where c.customer_id = $1 order by i.due_on`,
    [session.customer.id],
  );
  const subs = await sql<{ legal_name: string; tier: string; status: string; product_kind: string }>(
    `select c.legal_name, s.tier, s.status, s.product_kind
     from subscriptions s join companies c on c.id = s.company_id
     where s.customer_id = $1 order by c.legal_name, s.created_at desc`,
    [session.customer.id],
  );
  return (
    <div className="wrap">
      <H1>Compliance calendar</H1>
      <p>Dates marked draft must be confirmed against the current filing rules. Reminders do not file anything.</p>
      <H2>Subscription status</H2>
      {subs.length === 0 ? <p>No subscription on this account.</p> : (
        <ul>
          {subs.map((sub) => (
            <li key={`${sub.legal_name}-${sub.product_kind}-${sub.tier}-${sub.status}`}>
              {sub.legal_name}: {sub.product_kind === "compliance" ? (sub.tier === "plus" ? "Plus" : "Base") : sub.product_kind} · {sub.status}
              {sub.status === "past_due" ? " · entitlements paused until the renewal charge succeeds" : ""}
              {sub.status === "cancelled" ? " · subscription disabled" : ""}
            </li>
          ))}
        </ul>
      )}
      <H2>Deadlines</H2>
      <ul>
        {rows.map((row) => (
          <li key={`${row.legal_name}-${row.title}`}>{row.legal_name}: {row.title} · {formatDate(row.due_on)} · {row.status}</li>
        ))}
      </ul>
      <p><a href="/api/compliance-ics">Download calendar file</a></p>
    </div>
  );
}
