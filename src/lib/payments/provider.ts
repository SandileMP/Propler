export type PaymentIntent = {
  orderId: string;
  amountCents: number;
  currency: "ZAR";
  returnPath: string;
  email?: string;
  callbackUrl?: string;
  reference?: string;
  planCode?: string;
  metadata?: Record<string, string>;
};

export type PaymentResult = {
  provider: string;
  reference: string;
  status: "pending" | "paid" | "failed" | "cancelled";
  eventKey: string;
  authorizationCode?: string;
  customerEmail?: string;
};

export type CheckoutSession = {
  redirectPath: string;
  reference: string;
  authorizationUrl?: string;
  accessCode?: string;
};

export interface PaymentProvider {
  readonly name: string;
  createCheckout(intent: PaymentIntent): Promise<CheckoutSession>;
  verify(reference: string, expectedAmountCents: number): Promise<PaymentResult>;
}
