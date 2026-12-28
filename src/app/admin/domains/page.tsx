import { Forbidden, SignInGate } from "@/components/SignInGate";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { listDomains } from "@/lib/data";
import { domainStatuses } from "@/lib/status";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

function text(value: unknown): string {
  return value == null ? "" : String(value);
}

export default async function AdminDomainsPage() {
  if (!(await getViewer()).verified) return <SignInGate />;
  const staff = await requireStaff();
  if (!staff) return <Forbidden />;
  const rows = await listDomains();
  return (
    <div className="wrap">
      <H1>Domain and mailbox queue</H1>
      <p>Operators register the domain, set DNS and create mailboxes by hand. The customer stays the registrant. This queue does not log in to a registrar.</p>
      <ul>
        {rows.map((row) => {
          const id = text(row.id);
          const status = text(row.status);
          return (
            <li key={id}>
              <p>{text(row.domain_name)} · {status} · registrant {text(row.registrant_name)}</p>
              <form method="post" action="/api/admin/domain">
                <input type="hidden" name="domain_id" value={id} />
                <div className="field">
                  <label htmlFor={`status-${id}`}>Status</label>
                  <select id={`status-${id}`} name="status" defaultValue={status}>
                    {domainStatuses.map((option) => <option key={option} value={option}>{option}</option>)}
                  </select>
                </div>
                <div className="field"><label htmlFor={`dns-${id}`}>DNS and mailbox notes</label><textarea id={`dns-${id}`} name="dns_notes" defaultValue={text(row.dns_notes)} /></div>
                <button className="primary" type="submit">Save status</button>
              </form>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
