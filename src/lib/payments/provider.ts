export type PaymentIntent = {
  orderId: string;
  amountCents: number;
  currency: "ZAR";
  returnPath: string;
};

export type PaymentResult = {
  provider: string;
  reference: string;
  status: "pending" | "paid" | "failed" | "cancelled";
  eventKey: string;
};

export interface PaymentProvider {
  readonly name: string;
  createCheckout(intent: PaymentIntent): Promise<{ redirectPath: string; reference: string }>;
  verify(reference: string, expectedAmountCents: number): Promise<PaymentResult>;
}
