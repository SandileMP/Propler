import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { absoluteUrl } from "@/config/origin";
import { Placeholder } from "@/components/Placeholder";

export const metadata: Metadata = {
  title: "About",
  description: `${brand.name} helps founders start, run and grow a South African business.`,
  alternates: { canonical: absoluteUrl("/about") },
};

export default function AboutPage() {
  return (
    <div className="wrap">
      <h1>About {brand.name}</h1>
      <p>{brand.name} helps founders start a business, run it and stay compliant, and prepare to grow. The prep is automated and our team submits the filings after the customer approves them.</p>
      <p>{brand.name} is a private business. It is not CIPC, SARS or a government service.</p>
      <Placeholder>{brand.accreditationPlaceholder}</Placeholder>
      <p>Legal entity: {brand.legalName}</p>
      <p>Registration number: {brand.registrationNumber}</p>
      <p>Address: {brand.address}</p>
    </div>
  );
}
