import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { DraftBanner } from "@/components/Placeholder";
import { absoluteUrl } from "@/config/origin";
import { H1 } from "@/components/Heading";
export const metadata: Metadata = { title: "PAIA manual", description: "Draft PAIA manual.", alternates: { canonical: absoluteUrl("/paia") } };
export default function PaiaPage() {
  return <div className="wrap"><H1>PAIA manual</H1><DraftBanner>Draft. The PAIA manual is not approved for launch.</DraftBanner><p>{brand.legalName}, Reg No {brand.registrationNumber}, VAT No {brand.vatNumber}.</p><p>[PLACEHOLDER: Sandile to confirm the PAIA manual contents.]</p></div>;
}
