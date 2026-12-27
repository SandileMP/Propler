import { SignInGate } from "@/components/SignInGate";
import { sql } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { requireCustomer } from "@/lib/require-customer";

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
  return (
    <div className="wrap">
      <h1>Compliance calendar</h1>
      <p>Dates marked draft must be confirmed against the current filing rules. Reminders do not file anything.</p>
      <ul>
        {rows.map((row) => (
          <li key={`${row.legal_name}-${row.title}`}>{row.legal_name}: {row.title} · {formatDate(row.due_on)} · {row.status}</li>
        ))}
      </ul>
      <p><a href="/api/compliance-ics">Download calendar file</a></p>
    </div>
  );
}
