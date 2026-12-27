import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { absoluteUrl } from "@/config/origin";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact and support details.",
  alternates: { canonical: absoluteUrl("/contact") },
};

export default function ContactPage() {
  return (
    <div className="wrap">
      <h1>Contact</h1>
      <p>Email: {brand.supportEmail}</p>
      <p>Address: {brand.address}</p>
      <p>Support hours: {brand.supportHours}</p>
      <p><a href={brand.whatsappUrl}>{brand.whatsappLabel}</a></p>
      <p>{brand.name} is a private service and is not affiliated with CIPC, BizPortal, SARS or National Treasury.</p>
      <p>Please upload identity documents in the account, not in a chat.</p>
    </div>
  );
}
