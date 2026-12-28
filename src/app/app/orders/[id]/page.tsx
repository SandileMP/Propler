import { SignInGate } from "@/components/SignInGate";
import { getOrder, listOrderEvents } from "@/lib/data";
import { formatDateTime, rand } from "@/lib/format";
import { requireCustomer } from "@/lib/require-customer";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const { id } = await params;
  const order = await getOrder(id);
  if (!order || String(order.customer_id) !== session.customer.id) return <div className="wrap"><H1>Order not found</H1></div>;
  const events = await listOrderEvents(id);
  const status = String(order.status ?? "");
  const exceptionReason = String(order.exception_reason ?? "");
  return (
    <div className="wrap">
      <H1>Registration status</H1>
      <p><span className="status">{status}</span> · {rand(Number(order.amount_cents ?? 0) / 100)}</p>
      {status === "awaiting_payment" ? <p><a href={`/start/pay/${order.id}`}>Continue to payment</a></p> : null}
      {exceptionReason ? <p className="note">{exceptionReason}</p> : null}
      <p>Registered is shown only after staff record the outcome. This timeline does not mean a government portal was contacted automatically.</p>
      <ol className="timeline">
        {events.map((event) => (
          <li key={`${String(event.created_at ?? "")}-${String(event.status ?? "")}`}><strong>{String(event.label ?? "")}</strong><br /><span className="muted">{formatDateTime(String(event.created_at ?? ""))}</span></li>
        ))}
      </ol>
    </div>
  );
}
