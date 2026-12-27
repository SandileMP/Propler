import { SignInGate } from "@/components/SignInGate";
import { sql, sqlOne } from "@/lib/db";
import { formatDateTime, rand } from "@/lib/format";
import { requireCustomer } from "@/lib/require-customer";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const { id } = await params;
  const order = await sqlOne<{ id: string; status: string; amount_cents: number; exception_reason: string; customer_id: string }>(
    "select id, status, amount_cents, exception_reason, customer_id from orders where id = $1",
    [id],
  );
  if (!order || order.customer_id !== session.customer.id) return <div className="wrap"><H1>Order not found</H1></div>;
  const events = await sql<{ status: string; label: string; created_at: string }>(
    "select status, label, created_at from order_events where order_id = $1 order by created_at",
    [id],
  );
  return (
    <div className="wrap">
      <H1>Registration status</H1>
      <p><span className="status">{order.status}</span> · {rand(order.amount_cents / 100)}</p>
      {order.status === "awaiting_payment" ? <p><a href={`/start/pay/${order.id}`}>Continue to payment</a></p> : null}
      {order.exception_reason ? <p className="note">{order.exception_reason}</p> : null}
      <p>Registered is shown only after staff record the outcome. This timeline does not mean a government portal was contacted automatically.</p>
      <ol className="timeline">
        {events.map((event) => (
          <li key={`${event.created_at}-${event.status}`}><strong>{event.label}</strong><br /><span className="muted">{formatDateTime(event.created_at)}</span></li>
        ))}
      </ol>
    </div>
  );
}
