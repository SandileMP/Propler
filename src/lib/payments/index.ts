import { checkoutEnabled } from "@/config/launch";
import { PaystackPaymentProvider, paystackConfigured } from "./paystack";
import type { PaymentProvider } from "./provider";
import { SamplePaymentProvider } from "./sample";

export function getPaymentProvider(): PaymentProvider {
  if (paystackConfigured()) return new PaystackPaymentProvider();
  if (checkoutEnabled()) {
    throw new Error("Paystack keys are required when checkout is enabled.");
  }
  const selected = process.env.PAYMENT_PROVIDER?.trim();
  if (selected && selected !== "sample" && selected !== "paystack") return new SamplePaymentProvider();
  return new SamplePaymentProvider();
}

export { paystackConfigured, paystackLive, paystackPublicKey } from "./paystack";
