import { isPrelaunch } from "@/config/launch";
import { pricing, shownZar } from "@/config/pricing";

export function primaryCta(): { href: string; label: string } {
  if (isPrelaunch()) return { href: "/waitlist", label: "Join the waitlist" };
  return { href: "/app/register/new", label: `Register my company — ${shownZar(pricing.registration.totalZar)}` };
}
