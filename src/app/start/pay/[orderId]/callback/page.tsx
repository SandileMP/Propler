import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInGate } from "@/components/SignInGate";
import { sqlOne } from "@/lib/db";
import { fulfillPaidOrder } from "@/lib/payments/fulfill";
import { requireCustomer } from "@/lib/require-customer";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Payment callback", robots: { index: false, follow: false } };

export default async function PayCallbackPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ reference?: string; trxref?: string }>;
}) {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const { orderId } = await params;
  const query = await searchParams;
  const reference = query.reference || query.trxref || "";
  const order = await sqlOne<{ id: string; customer_id: string; kind: string; status: string }>(
    "select id, customer_id, kind, status from orders where id = $1",
    [orderId],
  );
  if (!order || order.customer_id !== session.customer.id) {
    return <div className="wrap"><H1>Order not found</H1></div>;
  }
  const payment = await sqlOne<{ provider_reference: string }>(
    "select provider_reference from payments where order_id = $1 order by created_at desc limit 1",
    [orderId],
  );
  if (!payment || (reference && reference !== payment.provider_reference)) {
    return <div className="wrap"><H1>Payment reference does not match this order</H1></div>;
  }
  const paid = await fulfillPaidOrder(orderId, session.customer.id);
  if (paid) redirect(order.kind === "registration" ? `/app/orders/${orderId}` : "/app/billing");
  return (
    <div className="wrap">
      <H1>Payment not verified yet</H1>
      <p>The callback page is not proof of payment. The server checks Paystack for this reference, amount and currency.</p>
      <p><a href={`/start/pay/${orderId}`}>Return to checkout</a></p>
    </div>
  );
}
