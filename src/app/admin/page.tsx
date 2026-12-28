import { Forbidden, SignInGate } from "@/components/SignInGate";
import { taskLabel } from "@/config/catalogue";
import { requireStaff } from "@/lib/admin";
import { getCompany, listOrders, listTasks } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { getViewer } from "@/lib/auth";
import { H1, H2 } from "@/components/Heading";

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

export default async function AdminQueuePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; kind?: string }>;
}) {
  const viewer = await getViewer();
  if (!viewer.verified) return <SignInGate reason={viewer.reason} />;
  const staff = await requireStaff();
  if (!staff) return <Forbidden />;
  const params = await searchParams;
  const statusFilter = params.status ?? "";
  const kindFilter = params.kind ?? "";
  const companyNames = new Map<string, string>();
  const tasks = (await listTasks())
    .filter((task) => (!statusFilter || text(task.status) === statusFilter) && (!kindFilter || text(task.kind) === kindFilter))
    .sort((a, b) => {
      const aBo = text(a.kind) === "initial_beneficial_ownership" ? 0 : 1;
      const bBo = text(b.kind) === "initial_beneficial_ownership" ? 0 : 1;
      if (aBo !== bBo) return aBo - bBo;
      const sla = nullsLast(text(a.sla_due_at), text(b.sla_due_at));
      if (sla) return sla;
      return nullsLast(text(a.due_on), text(b.due_on));
    });
  for (const task of tasks) {
    const companyId = text(task.company_id);
    if (!companyId || companyNames.has(companyId)) continue;
    const company = await getCompany(companyId);
    companyNames.set(companyId, text(company?.legal_name) || "Company");
  }
  const orders = (await listOrders(200))
    .filter((order) => text(order.status) !== "awaiting_payment")
    .slice(0, 50);
  return (
    <div className="wrap">
      <H1>Filing queue</H1>
      <p>Staff submit government filings manually. This queue does not contact CIPC, SARS or CSD. Base customers complete CSD themselves. Plus includes assisted CSD registration. The customer creates and controls the CSD account and enters login details on CSD.</p>
      <p><a href="/admin/kyc">KYC</a> · <a href="/admin/customers">Customers</a> · <a href="/admin/payments">Payments</a> · <a href="/admin/domains">Domains</a> · <a href="/admin/privacy">Privacy requests</a> · <a href="/admin/retention">Retention</a> · <a href="/admin/settings">Settings</a> · <a href="/admin/audit">Audit</a> · <a href="/admin/waitlist">Waitlist</a> · <a href="/admin/conversions">Conversions</a></p>
      <form method="get">
        <div className="field"><label htmlFor="status">Status</label><input id="status" name="status" defaultValue={params.status ?? ""} /></div>
        <div className="field"><label htmlFor="kind">Type</label><input id="kind" name="kind" defaultValue={params.kind ?? ""} /></div>
        <button className="primary" type="submit">Filter</button>
      </form>
      <H2>Tasks</H2>
      <table>
        <thead><tr><th>Company</th><th>Type</th><th>Status</th><th>Due</th><th>SLA</th><th>Assignee</th></tr></thead>
        <tbody>
          {tasks.map((task) => {
            const dueOn = text(task.due_on);
            const slaDueAt = text(task.sla_due_at);
            return (
              <tr key={text(task.id)}>
                <td><a href={`/admin/tasks/${text(task.id)}`}>{companyNames.get(text(task.company_id)) ?? "Company"}</a></td>
                <td>{taskLabel(text(task.kind))}</td>
                <td>{text(task.status)}</td>
                <td>{dueOn ? formatDate(dueOn) : "—"}</td>
                <td>{slaDueAt ? formatDate(slaDueAt) : "—"}</td>
                <td>{text(task.assignee_sub) ? "Claimed" : "Unclaimed"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <H2>Registration orders</H2>
      <ul>
        {orders.map((order) => (
          <li key={text(order.id)}><a href={`/admin/orders/${text(order.id)}`}>{text(order.status)}</a> · {formatDate(text(order.created_at))}</li>
        ))}
      </ul>
    </div>
  );
}
