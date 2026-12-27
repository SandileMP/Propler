import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { absoluteUrl } from "@/config/origin";
export const metadata: Metadata = { title: "Editorial policy", description: "How guides are written and reviewed.", alternates: { canonical: absoluteUrl("/editorial-policy") } };
export default function EditorialPolicyPage() {
  return (
    <div className="wrap">
      <h1>Editorial policy</h1>
      <p>{brand.name} publishes general information. Guides link to official sources and mark unconfirmed facts as drafts. We do not invent statistics, reviews or accreditation claims.</p>
      <p>Author: {brand.name}. Tax and legal pages need a named reviewer before launch.</p>
    </div>
  );
}
