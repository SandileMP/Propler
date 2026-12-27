import { Forbidden, SignInGate } from "@/components/SignInGate";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { sql } from "@/lib/db";
import { domainStatuses } from "@/lib/status";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function AdminDomainsPage() {
  if (!(await getViewer()).verified) return <SignInGate />;
  const staff = await requireStaff();
  if (!staff) return <Forbidden />;
  const rows = await sql<{ id: string; domain_name: string; status: string; dns_notes: string; registrant_name: string }>(
    "select id, domain_name, status, dns_notes, registrant_name from domains order by updated_at desc",
  );
  return (
    <div className="wrap">
      <H1>Domain and mailbox queue</H1>
      <p>Operators register the domain, set DNS and create mailboxes by hand. The customer stays the registrant. This queue does not log in to a registrar.</p>
      <ul>
        {rows.map((row) => (
          <li key={row.id}>
            <p>{row.domain_name} · {row.status} · registrant {row.registrant_name}</p>
            <form method="post" action="/api/admin/domain">
              <input type="hidden" name="domain_id" value={row.id} />
              <div className="field">
                <label htmlFor={`status-${row.id}`}>Status</label>
                <select id={`status-${row.id}`} name="status" defaultValue={row.status}>
                  {domainStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                </select>
              </div>
              <div className="field"><label htmlFor={`dns-${row.id}`}>DNS and mailbox notes</label><textarea id={`dns-${row.id}`} name="dns_notes" defaultValue={row.dns_notes} /></div>
              <button className="primary" type="submit">Save status</button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
