export function paystackEventKey(event: string, data: Record<string, unknown>): string {
  const id = data.id ?? data.reference ?? data.invoice_code ?? data.subscription_code ?? "unknown";
  return `${event}:${String(id)}`;
}

/** Returns true only the first time this event key is seen. */
export function claimEvent(seen: Set<string>, key: string): boolean {
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
}

export function chargeMatchesOrder(input: {
  status: string;
  amountCents: number;
  currency: string;
  expectedAmountCents: number;
}): boolean {
  return input.status === "success" && input.currency === "ZAR" && input.amountCents === input.expectedAmountCents;
}

/** Keep a cancelled subscription cancelled when an older success event arrives late. */
export function applyLifecycle(current: string, event: string): string {
  if (current === "cancelled" && event !== "subscription.create") return "cancelled";
  if (event === "invoice.payment_failed") return "past_due";
  if (event === "subscription.disable") return "cancelled";
  if (event === "subscription.not_renew") return "cancel_at_period_end";
  if (event === "charge.success" || event === "subscription.create" || event === "invoice.update") {
    if (current === "past_due" || current === "pending" || current === "awaiting_payment" || current === "") return "active";
  }
  return current || "active";
}

export function entitlementReady(paymentStatus: string): boolean {
  return paymentStatus === "paid";
}
