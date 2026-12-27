import { Forbidden, SignInGate } from "@/components/SignInGate";
import { taskLabel } from "@/config/catalogue";
import { requireStaff } from "@/lib/admin";
import { sql } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { getViewer } from "@/lib/auth";
import { H1, H2 } from "@/components/Heading";

export const dynamic = "force-dynamic";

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
  const tasks = await sql<{ id: string; kind: string; status: string; due_on: string | null; assignee_sub: string | null; legal_name: string; sla_due_at: string | null }>(
    `select t.id, t.kind, t.status, t.due_on, t.assignee_sub, t.sla_due_at, c.legal_name
     from compliance_tasks t join companies c on c.id = t.company_id
     where ($1 = '' or t.status = $1) and ($2 = '' or t.kind = $2)
     order by case when t.kind = 'initial_beneficial_ownership' then 0 else 1 end, t.sla_due_at nulls last, t.due_on nulls last`,
    [params.status ?? "", params.kind ?? ""],
  );
  const orders = await sql<{ id: string; status: string; created_at: string }>(
    "select id, status, created_at from orders where status <> 'awaiting_payment' order by created_at desc limit 50",
  );
  return (
    <div className="wrap">
      <H1>Filing queue</H1>
      <p>Staff submit government filings manually. This queue does not contact CIPC, SARS or CSD. Base customers complete CSD themselves. Plus includes assisted CSD registration. The customer creates and controls the CSD account and enters login details on CSD.</p>
      <p><a href="/admin/kyc">KYC</a> · <a href="/admin/customers">Customers</a> · <a href="/admin/payments">Payments</a> · <a href="/admin/domains">Domains</a> · <a href="/admin/privacy">Privacy requests</a> · <a href="/admin/retention">Retention</a> · <a href="/admin/settings">Settings</a> · <a href="/admin/audit">Audit</a> · <a href="/admin/waitlist">Waitlist</a></p>
      <form method="get">
        <div className="field"><label htmlFor="status">Status</label><input id="status" name="status" defaultValue={params.status ?? ""} /></div>
        <div className="field"><label htmlFor="kind">Type</label><input id="kind" name="kind" defaultValue={params.kind ?? ""} /></div>
        <button className="primary" type="submit">Filter</button>
      </form>
      <H2>Tasks</H2>
      <table>
        <thead><tr><th>Company</th><th>Type</th><th>Status</th><th>Due</th><th>SLA</th><th>Assignee</th></tr></thead>
        <tbody>
          {tasks.map((task) => (
            <tr key={task.id}>
              <td><a href={`/admin/tasks/${task.id}`}>{task.legal_name}</a></td>
              <td>{taskLabel(task.kind)}</td>
              <td>{task.status}</td>
              <td>{task.due_on ? formatDate(task.due_on) : "—"}</td>
              <td>{task.sla_due_at ? formatDate(task.sla_due_at) : "—"}</td>
              <td>{task.assignee_sub ? "Claimed" : "Unclaimed"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <H2>Registration orders</H2>
      <ul>
        {orders.map((order) => (
          <li key={order.id}><a href={`/admin/orders/${order.id}`}>{order.status}</a> · {formatDate(order.created_at)}</li>
        ))}
      </ul>
    </div>
  );
}
