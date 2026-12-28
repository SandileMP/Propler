import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInGate } from "@/components/SignInGate";
import { getOrder, latestPayment } from "@/lib/data";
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
  const order = await getOrder(orderId);
  if (!order || String(order.customer_id) !== session.customer.id) {
    return <div className="wrap"><H1>Order not found</H1></div>;
  }
  const payment = await latestPayment(orderId);
  if (!payment || (reference && reference !== String(payment.provider_reference ?? ""))) {
    return <div className="wrap"><H1>Payment reference does not match this order</H1></div>;
  }
  const paid = await fulfillPaidOrder(orderId, session.customer.id);
  if (paid) redirect(String(order.kind ?? "") === "registration" ? `/start/confirmation/${orderId}` : "/app/billing");
  return (
    <div className="wrap">
      <H1>Payment not verified yet</H1>
      <p>The callback page is not proof of payment. The server checks Paystack for this reference, amount and currency.</p>
      <p><a href={`/start/pay/${orderId}`}>Return to checkout</a></p>
    </div>
  );
}
