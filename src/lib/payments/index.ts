import { PaystackPaymentProvider, paystackConfigured } from "./paystack";
import type { PaymentProvider } from "./provider";
import { SamplePaymentProvider } from "./sample";

export function getPaymentProvider(): PaymentProvider {
  const selected = process.env.PAYMENT_PROVIDER?.trim();
  if (selected === "sample" || !paystackConfigured()) return new SamplePaymentProvider();
  if (selected && selected !== "paystack") return new SamplePaymentProvider();
  return new PaystackPaymentProvider();
}

export { paystackConfigured, paystackPublicKey } from "./paystack";
