import type { Metadata } from "next";
import { DraftBanner } from "@/components/Placeholder";
import { absoluteUrl } from "@/config/origin";

export const metadata: Metadata = {
  title: "Refund and cancellation policy",
  description: "Draft refund and cancellation policy.",
  alternates: { canonical: absoluteUrl("/refunds") },
  robots: { index: false, follow: true },
};

export default function RefundsPage() {
  return (
    <div className="wrap">
      <h1>Refund and cancellation policy</h1>
      <DraftBanner>Refund rules are unconfirmed. Do not treat this page as a promise.</DraftBanner>
      <p>[PLACEHOLDER: Sandile must confirm refunds when CIPC rejects a name or an application, and the cancellation rules for the annual compliance plan.]</p>
    </div>
  );
}
