import { taskLabel } from "@/config/catalogue";
import { pricing } from "@/config/pricing";
import { SignInGate } from "@/components/SignInGate";
import { getCompany, getTask } from "@/lib/data";
import { requireCustomer } from "@/lib/require-customer";
import { activeSubscription } from "@/lib/subscriptions";
import { H1, H2 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function TaskPage({ params }: { params: Promise<{ id: string; taskId: string }> }) {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const { id, taskId } = await params;
  const task = await getTask(taskId);
  const company = task ? await getCompany(String(task.company_id ?? "")) : null;
  if (!task || !company || String(company.customer_id) !== session.customer.id || String(task.company_id) !== id) {
    return <div className="wrap"><H1>Task not found</H1></div>;
  }
  const subscription = await activeSubscription(id);
  const plus = subscription?.tier === "plus";
  const kind = String(task.kind ?? "");
  const csd = kind === "csd";
  const customerNote = String(task.customer_note ?? "");
  return (
    <div className="wrap">
      <H1>{taskLabel(kind)}</H1>
      <p>Status: {String(task.status ?? "")}</p>
      {csd && !plus ? (
        <div className="card">
          <H2>CSD on {pricing.tiers.base.name}</H2>
          <p>{pricing.tiers.base.name} does not include assisted CSD registration. You can register on CSD yourself. Upgrade to {pricing.tiers.plus.name} for staff assistance.</p>
          <p>This app never asks for a CSD password or OTP.</p>
          <a className="btn btn-primary" href={`/app/companies/${id}/subscribe`}>Upgrade to Plus</a>
        </div>
      ) : null}
      {csd && plus ? (
        <div className="card">
          <H2>Assisted CSD registration</H2>
          <p>{pricing.tiers.plus.name} includes one assisted CSD registration. You create and control your own CSD account and enter bank details and login information directly on CSD. Staff can help prepare the registration. This app never asks for a CSD password or OTP, and nothing here logs into CSD for you.</p>
          <ol>
            <li>Open the official CSD site and keep your own login.</li>
            <li>Use the checklist. Staff assistance does not replace your control of the account.</li>
            <li>Record the supplier number here when CSD issues it, and upload the CSD report.</li>
          </ol>
          <form method="post" action="/api/csd">
            <input type="hidden" name="task_id" value={String(task.id)} />
            <div className="field"><label htmlFor="supplier_number">Supplier number</label><input id="supplier_number" name="supplier_number" required /></div>
            <button className="primary" type="submit">Record supplier number</button>
          </form>
        </div>
      ) : null}
      {!csd ? <p>{customerNote || "Staff will update this task after any required approval."}</p> : null}
    </div>
  );
}
