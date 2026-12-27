import type { Metadata } from "next";
import { SignInGate } from "@/components/SignInGate";
import { sqlOne } from "@/lib/db";
import { requireCustomer } from "@/lib/require-customer";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Payment status", robots: { index: false, follow: false } };

export default async function ConfirmationPage({ params }: { params: Promise<{ orderId: string }> }) {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const { orderId } = await params;
  const order = await sqlOne<{ id: string; status: string; customer_id: string }>(
    "select id, status, customer_id from orders where id = $1",
    [orderId],
  );
  if (!order || order.customer_id !== session.customer.id) {
    return <div className="wrap"><h1>Order not found</h1></div>;
  }
  const paid = order.status !== "awaiting_payment";
  return (
    <div className="wrap">
      <h1>{paid ? "Payment verified" : "Payment pending"}</h1>
      <p>{paid ? "The server has verified the sample payment. The order is in the filing queue." : "The payment is not verified yet."}</p>
      {paid ? <p><a className="btn btn-primary" href={`/app/registrations/${order.id}`}>Track this registration</a></p> : <p><a href={`/start/pay/${order.id}`}>Return to sample payment</a></p>}
    </div>
  );
}
