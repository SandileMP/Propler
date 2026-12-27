import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { absoluteUrl } from "@/config/origin";
import { H1 } from "@/components/Heading";

export const metadata: Metadata = {
  title: "PAIA manual",
  description: "PAIA contact details for Propler.",
  alternates: { canonical: absoluteUrl("/paia") },
};

export default function PaiaPage() {
  return (
    <div className="wrap">
      <H1>PAIA manual</H1>
      <p>This page is a placeholder. The full PAIA manual for {brand.legalName} is not published yet.</p>
      <p>{brand.legalName}, Reg No {brand.registrationNumber}, VAT No {brand.vatNumber}.</p>
      <p>Address: {brand.address}</p>
      <p>Phone: <a href={`tel:${brand.phoneE164}`}>{brand.phone}</a></p>
      <p>Email: <a href={`mailto:${brand.supportEmail}`}>{brand.supportEmail}</a></p>
      <p>Until the manual is published, send a PAIA request to {brand.supportEmail} and include enough detail for us to identify the record you want.</p>
    </div>
  );
}
