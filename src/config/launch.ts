/**
 * Public checkout stays closed unless CHECKOUT_ENABLED=true.
 * LAUNCH_MODE=live remains a local override for the same switch.
 */
export type LaunchMode = "prelaunch" | "live";

const configured: LaunchMode = "prelaunch";

export function launchMode(): LaunchMode {
  if (checkoutEnabled()) return "live";
  const override = process.env.LAUNCH_MODE?.trim();
  if (override === "live" || override === "prelaunch") return override;
  return configured;
}

export function isPrelaunch(): boolean {
  return !checkoutEnabled();
}

/** Public checkout and payment are open only when checkout is enabled. */
export function publicPaymentsOpen(): boolean {
  return checkoutEnabled();
}

/** One flag for CTAs, notices, payments and checkout routes. */
export function checkoutEnabled(): boolean {
  const flag = process.env.CHECKOUT_ENABLED?.trim().toLowerCase();
  if (flag === "true" || flag === "1") return true;
  if (flag === "false" || flag === "0") return false;
  return process.env.LAUNCH_MODE?.trim() === "live";
}

export function comingSoonNotice(brandName: string): string {
  return `${brandName} is not taking orders yet. Join the waitlist to hear when registration opens.`;
}

/** Public checkout endpoints stay closed until CHECKOUT_ENABLED=true. */
export function publicCheckoutClosed(): Response | null {
  if (checkoutEnabled()) return null;
  return new Response("Checkout is closed until launch.", { status: 403 });
}

export function productionRuntime(): boolean {
  return process.env.NODE_ENV === "production" || checkoutEnabled();
}
