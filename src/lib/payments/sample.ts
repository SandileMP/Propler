import type { PaymentIntent, PaymentProvider, PaymentResult } from "./provider";

/**
 * Sample payment provider. No card or bank details are collected.
 * Replace getPaymentProvider() with PayFast, Yoco or Ozow adapters later.
 * Those adapters must verify signatures, merchant id, reference, currency and amount.
 */
export class SamplePaymentProvider implements PaymentProvider {
  readonly name = "sample";

  async createCheckout(intent: PaymentIntent): Promise<{ redirectPath: string; reference: string }> {
    const reference = `SAMPLE-${intent.orderId.slice(0, 8).toUpperCase()}`;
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

export function getPaymentProvider(): PaymentProvider {
  const selected = process.env.PAYMENT_PROVIDER?.trim() || "sample";
  if (selected !== "sample") {
    throw new Error(
      `Payment provider "${selected}" is not wired yet. Set PAYMENT_PROVIDER=sample or add an adapter.`,
    );
  }
  return new SamplePaymentProvider();
}
