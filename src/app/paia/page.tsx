import type { Metadata } from "next";
import { DraftBanner } from "@/components/Placeholder";
import { absoluteUrl } from "@/config/origin";
export const metadata: Metadata = { title: "PAIA manual", description: "Draft PAIA manual.", alternates: { canonical: absoluteUrl("/paia") } };
export default function PaiaPage() {
  return <div className="wrap"><h1>PAIA manual</h1><DraftBanner>Draft. The PAIA manual is not approved for launch.</DraftBanner><p>[PLACEHOLDER: Sandile to confirm the PAIA manual contents.]</p></div>;
}
