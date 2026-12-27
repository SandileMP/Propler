import { Forbidden, SignInGate } from "@/components/SignInGate";
import { taskLabel } from "@/config/catalogue";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { H1, H2 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function AdminTaskPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer();
  if (!viewer.verified) return <SignInGate />;
  if (!(await requireStaff())) return <Forbidden />;
  const { id } = await params;
  const task = await sqlOne<{ id: string; kind: string; status: string; internal_note: string; legal_name: string; assignee_sub: string | null; sla_due_at: string | null }>(
    `select t.id, t.kind, t.status, t.internal_note, t.assignee_sub, t.sla_due_at, c.legal_name
     from compliance_tasks t join companies c on c.id = t.company_id where t.id = $1`,
    [id],
  );
  if (!task) return <div className="wrap"><H1>Task not found</H1></div>;
  const filings = await sql<{ method: string; portal: string; authority_reference: string; staff_minutes: number }>(
    "select method, portal, authority_reference, staff_minutes from filing_records where task_id = $1 order by created_at",
    [id],
  );
  const subscription = await sqlOne<{ tier: string }>(
    `select s.tier from compliance_tasks t
     join subscriptions s on s.company_id = t.company_id
     where t.id = $1 and s.status in ('active', 'cancel_at_period_end')
     order by s.created_at desc limit 1`,
    [id],
  );
  const csd = task.kind === "csd";
  const plusCsd = csd && subscription?.tier === "plus";
  return (
    <div className="wrap">
      <H1>{task.legal_name}: {taskLabel(task.kind)}</H1>
      <p>Status: {task.status}. Assignee: {task.assignee_sub || "unclaimed"}. SLA: {task.sla_due_at || "not set"}.</p>
      <section className="card">
        <H2>Filing worksheet</H2>
        <p>Read-only summary for manual capture. Copy the fields into the official portal yourself. Do not paste customer passwords here.</p>
        <p>Company: {task.legal_name}</p>
        <p>Task: {taskLabel(task.kind)}</p>
      </section>
      {csd && !plusCsd ? (
        <p className="note">This company is not on Plus. CSD stays customer-led. Staff guide and track it, and do not submit CSD. Do not record CSD passwords or OTPs.</p>
      ) : null}
      {plusCsd ? (
        <p className="note">Plus includes assisted CSD registration. The customer creates and controls the CSD account and enters login details on CSD. Staff may help prepare the filing. Do not automate the CSD portal, and do not record passwords or OTPs.</p>
      ) : null}
      {!csd || plusCsd ? (
        <form className="card" method="post" action="/api/admin/task">
          <input type="hidden" name="task_id" value={task.id} />
          <div className="field">
            <label htmlFor="action">Action</label>
            <select id="action" name="action">
              <option value="claim">Claim</option>
              <option value="in_progress">Mark in progress</option>
              <option value="submitted">Mark submitted</option>
              <option value="accepted">Mark accepted</option>
              <option value="blocked">Mark blocked</option>
            </select>
          </div>
          <div className="field"><label htmlFor="method">Method</label>
            <select id="method" name="method">
              <option value="staff_manual">staff_manual</option>
              <option value="official_delegated">official_delegated</option>
              <option value="customer_self">customer_self</option>
            </select>
          </div>
          <div className="field"><label htmlFor="portal">Portal</label><input id="portal" name="portal" defaultValue="CIPC" /></div>
          <div className="field"><label htmlFor="reference">Authority reference</label><input id="reference" name="reference" /></div>
          <div className="field"><label htmlFor="minutes">Staff minutes</label><input id="minutes" name="minutes" type="number" defaultValue={15} /></div>
          <div className="field"><label htmlFor="note">Internal note</label><textarea id="note" name="note" defaultValue={task.internal_note} /></div>
          <p className="hint">Accepted requires an authority reference. After a failed filing, check the portal manually before retrying.</p>
          <button className="primary" type="submit">Save</button>
        </form>
      ) : null}
      <H2>Filing records</H2>
      <ul>{filings.map((filing) => <li key={filing.authority_reference + filing.method}>{filing.method} · {filing.portal} · {filing.authority_reference || "no reference"} · {filing.staff_minutes} min</li>)}</ul>
    </div>
  );
}
