import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { DraftBanner } from "@/components/Placeholder";
import { absoluteUrl } from "@/config/origin";
import { H1, H2 } from "@/components/Heading";

export const metadata: Metadata = {
  title: "Privacy notice",
  description: "Draft POPIA privacy notice.",
  alternates: { canonical: absoluteUrl("/privacy") },
  robots: { index: false, follow: true },
};

export default function PrivacyPage() {
  return (
    <div className="wrap">
      <H1>Privacy notice</H1>
      <DraftBanner>This POPIA notice is a draft. It is not legal advice and is not approved for launch.</DraftBanner>
      <p>Responsible party: {brand.legalName}, Reg No {brand.registrationNumber}, VAT No {brand.vatNumber}. Information Officer: {brand.informationOfficer}.</p>
      <H2>What we collect</H2>
      <p>Waitlist email and optional service interest. Registration details, director identity details, uploaded documents, and order status. Marketing email only if you opt in, and that consent is separate from the waitlist.</p>
      <H2>Why</H2>
      <p>To prepare a registration, support compliance, respond to a waitlist request, and send marketing only with separate consent.</p>
      <H2>Who receives data</H2>
      <p>CIPC, and later a payment provider and email provider, only as needed for the service. [DRAFT: list confirmed processors and any cross-border transfer.]</p>
      <H2>Your rights</H2>
      <p>You may ask to access, correct or delete personal information, and you may complain to the Information Regulator. If you submit another director&apos;s details, tell that person.</p>
      <p>Retention periods: [PLACEHOLDER: Sandile to confirm].</p>
    </div>
  );
}
