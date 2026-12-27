/** Customer-facing billing states driven by Paystack webhooks. */
export function dunningMessage(status: string): string | null {
  if (status === "past_due") {
    return "The last renewal payment failed. Update the card to keep this subscription active.";
  }
  if (status === "cancel_at_period_end") {
    return "This subscription stays active until the end of the current period, then stops.";
  }
  if (status === "cancelled") {
    return "This subscription is cancelled.";
  }
  return null;
}

export function subscriptionIsBillable(status: string): boolean {
  return status === "active" || status === "cancel_at_period_end" || status === "past_due";
}
