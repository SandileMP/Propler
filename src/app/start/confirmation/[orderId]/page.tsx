import type { Metadata } from "next";
import { cookies } from "next/headers";
import { ConversionBeacon } from "@/components/ConversionBeacon";
import { SignInGate } from "@/components/SignInGate";
import { browserPaymentConversion, verifiedPaidRegistration } from "@/lib/conversions";
import { parseConsentChoice } from "@/lib/consent-choice";
import { getOrder } from "@/lib/data";
import { fulfillPaidOrder } from "@/lib/payments/fulfill";
import { requireCustomer } from "@/lib/require-customer";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Payment status", robots: { index: false, follow: false } };

export default async function ConfirmationPage({ params }: { params: Promise<{ orderId: string }> }) {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const { orderId } = await params;
  const order = await getOrder(orderId);
  if (!order || String(order.customer_id) !== session.customer.id) {
    return <div className="wrap"><H1>Order not found</H1></div>;
  }
  if (String(order.status ?? "") === "awaiting_payment") {
    await fulfillPaidOrder(orderId, session.customer.id);
  }
  const verified = await verifiedPaidRegistration(orderId, session.customer.id);
  const cookieStore = await cookies();
  const consent = parseConsentChoice(cookieStore.get("propler_consent")?.value);
  const conversion = verified ? await browserPaymentConversion(orderId, session.customer.id, consent) : null;
  return (
    <div className="wrap">
      <H1>{verified ? "Payment verified" : "Payment pending"}</H1>
      <p>{verified ? "The server has verified the payment. The order is in the filing queue." : "The payment is not verified yet."}</p>
      {verified ? <p><a className="btn btn-primary" href={`/app/orders/${order.id}`}>Track this registration</a></p> : <p><a href={`/start/pay/${order.id}`}>Return to payment</a></p>}
      {conversion ? (
        <ConversionBeacon
          kind="payment"
          transactionId={conversion.transactionId}
          value={conversion.value}
          currency={conversion.currency}
          email={conversion.email}
          phone={conversion.phone}
        />
      ) : null}
    </div>
  );
}
