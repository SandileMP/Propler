import { SignInGate } from "@/components/SignInGate";
import { retention } from "@/config/retention";
import { sql } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { requireCustomer } from "@/lib/require-customer";
import { H1, H2 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function PrivacyRequestsPage() {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const rows = await sql<{ id: string; kind: string; status: string; due_at: string | null; created_at: string }>(
    "select id, kind, status, due_at, created_at from privacy_requests where customer_id = $1 order by created_at desc",
    [session.customer.id],
  );
  return (
    <div className="wrap">
      <H1>Privacy requests</H1>
      <p>Ask for access, correction, deletion or objection. The operator queue aims to finish within 30 days.</p>
      <form className="card" method="post" action="/api/privacy-requests">
        <div className="field">
          <label htmlFor="kind">Request</label>
          <select id="kind" name="kind">
            <option value="access">Access</option>
            <option value="correction">Correction</option>
            <option value="deletion">Deletion</option>
            <option value="objection">Objection</option>
          </select>
        </div>
        <div className="field"><label htmlFor="detail">Detail</label><textarea id="detail" name="detail" required /></div>
        <button className="primary" type="submit">Send request</button>
      </form>
      <H2>Your requests</H2>
      <ul>{rows.map((row) => <li key={row.id}>{row.kind} · {row.status} · opened {formatDate(row.created_at)}{row.due_at ? ` · due ${formatDate(row.due_at)}` : ""}</li>)}</ul>
      <p className="small">Retention: waitlist {retention.waitlistDays} days, documents {retention.documentDays} days, audit {retention.auditDays} days.</p>
    </div>
  );
}
