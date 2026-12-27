import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { DraftBanner } from "@/components/Placeholder";
import { absoluteUrl } from "@/config/origin";
import { H1 } from "@/components/Heading";

export const metadata: Metadata = {
  title: "Terms and conditions",
  description: "Draft terms and conditions.",
  alternates: { canonical: absoluteUrl("/terms") },
  robots: { index: false, follow: true },
};

export default function TermsPage() {
  return (
    <div className="wrap">
      <H1>Terms and conditions</H1>
      <DraftBanner>These terms are a draft and are not approved for launch.</DraftBanner>
      <p>{brand.legalName}, Reg No {brand.registrationNumber}, VAT No {brand.vatNumber}, is a private service. It is not CIPC or SARS.</p>
      <p>You must review the application and authorise filing before staff submit it. CIPC decides whether to register a company or accept a name.</p>
      <p>Prices, VAT treatment and inclusions that are marked unconfirmed are not a final offer.</p>
      <p>[PLACEHOLDER: governing terms, liability and mandate wording for legal review.]</p>
    </div>
  );
}
