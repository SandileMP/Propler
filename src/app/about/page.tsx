import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { absoluteUrl } from "@/config/origin";
import { JsonLd } from "@/components/JsonLd";
import { Placeholder } from "@/components/Placeholder";
import { organizationLd } from "@/lib/seo";
import { H1 } from "@/components/Heading";

export const metadata: Metadata = {
  title: "About",
  description: `${brand.name} helps founders start, run and grow a South African business.`,
  alternates: { canonical: absoluteUrl("/about") },
};

export default function AboutPage() {
  return (
    <div className="wrap">
      <JsonLd data={organizationLd()} />
      <H1>About {brand.name}</H1>
      <p>{brand.name} helps founders start a business, run it and stay compliant, and prepare to grow. The prep is automated and our team submits the filings after the customer approves them.</p>
      <p>{brand.name} is a private business. It is not affiliated with CIPC, BizPortal, SARS or National Treasury.</p>
      <Placeholder>{brand.accreditationPlaceholder}</Placeholder>
      <p>Legal entity: {brand.legalName}</p>
      <p>Registration number: {brand.registrationNumber}</p>
      <p>VAT number: {brand.vatNumber}</p>
      <p>Address: {brand.address}</p>
    </div>
  );
}
