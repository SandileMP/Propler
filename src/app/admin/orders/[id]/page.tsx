import { Forbidden, SignInGate } from "@/components/SignInGate";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { getOrder, listAuditByOrder } from "@/lib/data";
import { registrationStatuses } from "@/lib/status";
import { H1, H2 } from "@/components/Heading";

export const dynamic = "force-dynamic";

function text(value: unknown): string {
  return value == null ? "" : String(value);
}

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await getViewer()).verified) return <SignInGate />;
  if (!(await requireStaff())) return <Forbidden />;
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) return <div className="wrap"><H1>Order not found</H1></div>;
  const events = (await listAuditByOrder(id)).slice().sort((a, b) => text(a.created_at).localeCompare(text(b.created_at)));
  return (
    <div className="wrap">
      <H1>Order {text(order.status)}</H1>
      <form className="card" method="post" action="/api/admin/order">
        <input type="hidden" name="order_id" value={text(order.id)} />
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
      <form className="card" method="post" action="/api/admin/cor" encType="multipart/form-data">
        <input type="hidden" name="order_id" value={text(order.id)} />
        <div className="field">
          <label htmlFor="certificate">CoR 14.3</label>
          <input id="certificate" name="certificate" type="file" accept="application/pdf,image/jpeg,image/png" required />
        </div>
        <p>Upload the registration certificate before marking the company registered. Filing stays manual.</p>
        <button className="primary" type="submit">Upload CoR 14.3</button>
      </form>
      <H2>Audit trail</H2>
      <ul>{events.map((event) => <li key={text(event.created_at) + text(event.action)}>{text(event.action)}: {text(event.detail)}</li>)}</ul>
    </div>
  );
}
