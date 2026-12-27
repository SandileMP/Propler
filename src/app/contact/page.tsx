import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { absoluteUrl } from "@/config/origin";
import { H1 } from "@/components/Heading";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact Propler in Pretoria East.",
  alternates: { canonical: absoluteUrl("/contact") },
};

export default function ContactPage() {
  return (
    <div className="wrap">
      <H1>Contact</H1>
      <p>{brand.legalName} · Reg No {brand.registrationNumber} · VAT No {brand.vatNumber}</p>
      <p>Address: {brand.address}</p>
      <p>Phone: <a href={`tel:${brand.phoneE164}`}>{brand.phone}</a></p>
      <p>WhatsApp: <a href={brand.whatsappUrl}>{brand.phone}</a></p>
      <p>Email: <a href={`mailto:${brand.supportEmail}`}>{brand.supportEmail}</a></p>
      <p>{brand.name} is a private service and is not affiliated with CIPC, BizPortal, SARS or National Treasury.</p>
      <p>Please do not send identity documents by email or chat. Use the waitlist if you want to hear when registration opens.</p>
    </div>
  );
}
