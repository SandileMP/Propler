import { Forbidden, SignInGate } from "@/components/SignInGate";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { sql } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { canDeletePersonalData } from "@/lib/roles";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function AdminPrivacyPage() {
  const staff = await requireStaff();
  if (!(await getViewer()).verified) return <SignInGate />;
  if (!staff) return <Forbidden />;
  const rows = await sql<{ id: string; kind: string; status: string; due_at: string | null; email: string }>(
    `select r.id, r.kind, r.status, r.due_at, c.email
     from privacy_requests r join customers c on c.id = r.customer_id
     order by r.due_at nulls last, r.created_at`,
  );
  return (
    <div className="wrap">
      <H1>Privacy request queue</H1>
      <p>Each request has a 30-day SLA. Export prepares a copy. Deletion is limited to an admin.</p>
      <ul>
        {rows.map((row) => (
          <li key={row.id}>
            <p>{row.kind} · {row.status} · {row.email || "no email"}{row.due_at ? ` · due ${formatDate(row.due_at)}` : ""}</p>
            <form method="post" action="/api/admin/privacy">
              <input type="hidden" name="request_id" value={row.id} />
              <button className="primary" type="submit" name="action" value="export">Export</button>
              <button type="submit" name="action" value="close">Close</button>
              {canDeletePersonalData(staff.role) ? <button type="submit" name="action" value="delete">Delete personal data</button> : null}
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
