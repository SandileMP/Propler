import type { Metadata } from "next";
import { CookieConsent } from "@/components/CookieConsent";
import { H1 } from "@/components/Heading";

export const metadata: Metadata = {
  title: "Cookie choices",
  robots: { index: false, follow: false },
};

export default function CookieChoicesPage() {
  return (
    <div className="wrap">
      <H1>Cookie choices</H1>
      <p>You can change analytics, advertising measurement and ad personalisation at any time. Essential cookies stay on because sign-in and first-touch attribution need them.</p>
      <CookieConsent forceOpen />
    </div>
  );
}
