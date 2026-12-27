/**
 * Launch mode. Default is pre-launch: public CTAs join a waitlist and the
 * public site does not take payments. Flip to "live" to open checkout.
 * Signed-in testers can still open the registration wizard while the flag is prelaunch.
 * Keep prelaunch until FIC registration and the payment provider are ready.
 *
 * LAUNCH_MODE=live overrides the default without editing this file.
 */
export type LaunchMode = "prelaunch" | "live";

const configured: LaunchMode = "prelaunch";

export function launchMode(): LaunchMode {
  const override = process.env.LAUNCH_MODE?.trim();
  if (override === "live" || override === "prelaunch") return override;
  return configured;
}

export function isPrelaunch(): boolean {
  return launchMode() === "prelaunch";
}

/** Public checkout and payment are open only in live mode. */
export function publicPaymentsOpen(): boolean {
  return launchMode() === "live";
}

/** One flag for CTAs, notices, JSON-LD and llms.txt. */
export function checkoutEnabled(): boolean {
  return publicPaymentsOpen();
}

export function comingSoonNotice(brandName: string): string {
  return `${brandName} is not taking orders yet. Join the waitlist to hear when registration opens.`;
}

/** Public checkout endpoints stay closed until FIC and live checkout. Signed-in testers use the registration wizard. */
export function publicCheckoutClosed(): Response | null {
  if (checkoutEnabled()) return null;
  return new Response("Checkout is closed until launch.", { status: 403 });
}
