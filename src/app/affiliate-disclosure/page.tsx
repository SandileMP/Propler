import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { absoluteUrl } from "@/config/origin";
import { H1 } from "@/components/Heading";

export const metadata: Metadata = {
  title: "Affiliate disclosure",
  description: `${brand.name} does not currently publish paid affiliate links. Any future commission will be disclosed next to the link.`,
  alternates: { canonical: absoluteUrl("/affiliate-disclosure") },
};

export default function AffiliateDisclosurePage() {
  return (
    <div className="wrap">
      <H1>Affiliate disclosure</H1>
      <p>{brand.name} does not currently publish paid affiliate links, and no commission arrangement is in place.</p>
      <p>If a paid affiliate link is added later, the page will say so before the first link and next to that link: Affiliate link: {brand.name} may earn a commission if you sign up through this link.</p>
      <p>Credit pages are general information only. They do not collect ID numbers or credit reports.</p>
    </div>
  );
}
