import type { CheckoutSession, PaymentIntent, PaymentProvider, PaymentResult } from "./provider";

/**
 * Sample payment provider. Used only when Paystack keys are absent.
 * It does not collect card or bank details.
 */
export class SamplePaymentProvider implements PaymentProvider {
  readonly name = "sample";

  async createCheckout(intent: PaymentIntent): Promise<CheckoutSession> {
    const reference = intent.reference || `SAMPLE-${intent.orderId.replace(/-/g, "").slice(0, 12).toUpperCase()}`;
    return {
      reference,
      redirectPath: `/start/pay/${intent.orderId}?ref=${encodeURIComponent(reference)}`,
    };
  }

  async verify(reference: string, expectedAmountCents: number): Promise<PaymentResult> {
    if (!reference.startsWith("SAMPLE-") || expectedAmountCents <= 0) {
      return {
        provider: this.name,
        reference,
        status: "failed",
        eventKey: `sample-fail-${reference}`,
      };
    }
    return {
      provider: this.name,
      reference,
      status: "paid",
      eventKey: `sample-paid-${reference}-${expectedAmountCents}`,
    };
  }
}
