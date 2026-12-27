import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { DraftBanner } from "@/components/Placeholder";
import { absoluteUrl } from "@/config/origin";
import { H1 } from "@/components/Heading";

export const metadata: Metadata = {
  title: "Refund and cancellation policy",
  description: "Draft refund and cancellation policy.",
  alternates: { canonical: absoluteUrl("/refunds") },
  robots: { index: false, follow: true },
};

export default function RefundsPage() {
  return (
    <div className="wrap">
      <H1>Refund and cancellation policy</H1>
      <DraftBanner>Refund rules are unconfirmed. Do not treat this page as a promise.</DraftBanner>
      <p>{brand.legalName}, Reg No {brand.registrationNumber}, VAT No {brand.vatNumber}.</p>
      <p>[PLACEHOLDER: Sandile must confirm refunds when CIPC rejects a name or an application, and the cancellation rules for the annual compliance plan.]</p>
    </div>
  );
}
