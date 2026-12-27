import { Forbidden, SignInGate } from "@/components/SignInGate";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { registrationStatuses } from "@/lib/status";

export const dynamic = "force-dynamic";

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await getViewer()).verified) return <SignInGate />;
  if (!(await requireStaff())) return <Forbidden />;
  const { id } = await params;
  const order = await sqlOne<{ id: string; status: string; with_name: boolean }>("select id, status, with_name from orders where id = $1", [id]);
  if (!order) return <div className="wrap"><h1>Order not found</h1></div>;
  const events = await sql<{ action: string; detail: string; created_at: string }>(
    "select action, detail, created_at from audit_events where order_id = $1 order by created_at",
    [id],
  );
  return (
    <div className="wrap">
      <h1>Order {order.status}</h1>
      <form className="card" method="post" action="/api/admin/order">
        <input type="hidden" name="order_id" value={order.id} />
        <div className="field">
          <label htmlFor="status">New status</label>
          <select id="status" name="status">
            {registrationStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </div>
        <div className="field"><label htmlFor="reason">Reason</label><input id="reason" name="reason" /></div>
        <div className="field"><label htmlFor="company_name">Company name, if registered</label><input id="company_name" name="company_name" /></div>
        <div className="field"><label htmlFor="registration_number">Registration number</label><input id="registration_number" name="registration_number" /></div>
        <div className="field"><label htmlFor="registered_on">Registration date</label><input id="registered_on" name="registered_on" type="date" /></div>
        <button className="primary" type="submit">Update status</button>
      </form>
      <h2>Audit trail</h2>
      <ul>{events.map((event) => <li key={event.created_at + event.action}>{event.action}: {event.detail}</li>)}</ul>
    </div>
  );
}
