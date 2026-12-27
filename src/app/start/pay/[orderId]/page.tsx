import type { Metadata } from "next";
import { SignInGate } from "@/components/SignInGate";
import { sqlOne } from "@/lib/db";
import { rand } from "@/lib/format";
import { requireCustomer } from "@/lib/require-customer";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sample payment", robots: { index: false, follow: false } };

export default async function PayPage({ params }: { params: Promise<{ orderId: string }> }) {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const { orderId } = await params;
  const order = await sqlOne<{ id: string; amount_cents: number; status: string; customer_id: string }>(
    "select id, amount_cents, status, customer_id from orders where id = $1",
    [orderId],
  );
  if (!order || order.customer_id !== session.customer.id) {
    return <div className="wrap"><h1>Order not found</h1></div>;
  }
  return (
    <div className="wrap">
      <h1>Sample payment</h1>
      <p>This is a stub. No card, Instant EFT or bank login is requested.</p>
      <p>Amount due: <span className="price">{rand(order.amount_cents / 100)}</span></p>
      <p>Status: {order.status}</p>
      <form method="post" action="/api/checkout/confirm-payment">
        <input type="hidden" name="order_id" value={order.id} />
        <button className="primary" type="submit">Confirm sample payment</button>
      </form>
    </div>
  );
}
