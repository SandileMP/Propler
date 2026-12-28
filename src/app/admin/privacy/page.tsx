import { Forbidden, SignInGate } from "@/components/SignInGate";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { getCustomer, listPrivacy } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { canDeletePersonalData } from "@/lib/roles";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

function text(value: unknown): string {
  return value == null ? "" : String(value);
}

function nullsLast(a: string, b: string): number {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return a.localeCompare(b);
}

export default async function AdminPrivacyPage() {
  const staff = await requireStaff();
  if (!(await getViewer()).verified) return <SignInGate />;
  if (!staff) return <Forbidden />;
  const rows = (await listPrivacy()).slice().sort((a, b) => {
    const due = nullsLast(text(a.due_at), text(b.due_at));
    if (due) return due;
    return text(a.created_at).localeCompare(text(b.created_at));
  });
  const emails = new Map<string, string>();
  for (const row of rows) {
    const customerId = text(row.customer_id);
    if (!customerId || emails.has(customerId)) continue;
    const customer = await getCustomer(customerId);
    emails.set(customerId, text(customer?.email));
  }
  return (
    <div className="wrap">
      <H1>Privacy request queue</H1>
      <p>Each request has a 30-day SLA. Export prepares a copy. Deletion is limited to an admin.</p>
      <ul>
        {rows.map((row) => {
          const dueAt = text(row.due_at);
          const email = emails.get(text(row.customer_id)) ?? "";
          return (
            <li key={text(row.id)}>
              <p>{text(row.kind)} · {text(row.status)} · {email || "no email"}{dueAt ? ` · due ${formatDate(dueAt)}` : ""}</p>
              <form method="post" action="/api/admin/privacy">
                <input type="hidden" name="request_id" value={text(row.id)} />
                <button className="primary" type="submit" name="action" value="export">Export</button>
                <button type="submit" name="action" value="close">Close</button>
                {canDeletePersonalData(staff.role) ? <button type="submit" name="action" value="delete">Delete personal data</button> : null}
              </form>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
