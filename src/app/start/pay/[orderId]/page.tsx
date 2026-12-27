import type { Metadata } from "next";
import { PaystackInline } from "@/components/PaystackInline";
import { SignInGate } from "@/components/SignInGate";
import { sqlOne } from "@/lib/db";
import { rand } from "@/lib/format";
import { ensurePaystackCheckout } from "@/lib/payments/checkout-session";
import { paystackConfigured } from "@/lib/payments";
import { isPaystackCheckoutUrl } from "@/lib/payments/origin";
import { requireCustomer } from "@/lib/require-customer";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Payment", robots: { index: false, follow: false } };

export default async function PayPage({ params }: { params: Promise<{ orderId: string }> }) {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const { orderId } = await params;
  const order = await sqlOne<{ id: string; amount_cents: number; status: string; customer_id: string; kind: string }>(
    "select id, amount_cents, status, customer_id, kind from orders where id = $1",
    [orderId],
  );
  if (!order || order.customer_id !== session.customer.id) {
    return <div className="wrap"><H1>Order not found</H1></div>;
  }
  if (order.status !== "awaiting_payment") {
    return (
      <div className="wrap">
        <H1>Payment already recorded</H1>
        <p><a href={order.kind === "registration" ? `/app/orders/${order.id}` : "/app/billing"}>Continue</a></p>
      </div>
    );
  }
  if (!paystackConfigured()) {
    return (
      <div className="wrap">
        <H1>Sample payment</H1>
        <p>Paystack test keys are not set, so this local sample provider is used. No card, Instant EFT or bank login is requested.</p>
        <p>Amount due: <span className="price">{rand(order.amount_cents / 100)}</span></p>
        <p>Status: {order.status}</p>
        <form method="post" action="/api/checkout/confirm-payment">
          <input type="hidden" name="order_id" value={order.id} />
          <button className="primary" type="submit">Confirm sample payment</button>
        </form>
      </div>
    );
  }
  let checkout: { authorizationUrl: string; accessCode: string; reference: string } | null = null;
  let error = "";
  try {
    checkout = await ensurePaystackCheckout(order.id, session.customer.id);
  } catch (caught) {
    error = caught instanceof Error ? caught.message : "Paystack checkout could not be started.";
  }
  const redirectOk = checkout ? isPaystackCheckoutUrl(checkout.authorizationUrl) : false;
  return (
    <div className="wrap">
      <H1>Pay with Paystack</H1>
      <p>Test mode checkout. The server charges the catalogue amount in ZAR cents and verifies the payment before the order moves on.</p>
      <p>Amount due: <span className="price">{rand(order.amount_cents / 100)}</span></p>
      {error ? <p className="note">{error}</p> : null}
      {redirectOk && checkout ? (
        <div className="actions">
          <a className="btn btn-primary" href={checkout.authorizationUrl}>Continue to Paystack</a>
          <PaystackInline accessCode={checkout.accessCode} callbackPath={`/start/pay/${order.id}/callback`} />
        </div>
      ) : <p>Checkout is not ready yet. Refresh this page to try again.</p>}
    </div>
  );
}
