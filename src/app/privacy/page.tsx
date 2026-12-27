import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { absoluteUrl } from "@/config/origin";
import { H1, H2 } from "@/components/Heading";

export const metadata: Metadata = {
  title: "Privacy notice",
  description: "POPIA privacy notice for Propler.",
  alternates: { canonical: absoluteUrl("/privacy") },
  robots: { index: true, follow: true },
};

export default function PrivacyPage() {
  return (
    <div className="wrap">
      <H1>Privacy notice</H1>
      <p>Responsible party: {brand.legalName}, Reg No {brand.registrationNumber}, VAT No {brand.vatNumber}.</p>
      <p>Address: {brand.address}</p>
      <p>Phone: <a href={`tel:${brand.phoneE164}`}>{brand.phone}</a></p>
      <p>Email: <a href={`mailto:${brand.supportEmail}`}>{brand.supportEmail}</a></p>
      <H2>What we collect</H2>
      <p>On this website we collect the waitlist email address, and a name or service interest if you choose to give them. We also record that you agreed we may contact you about this service. Marketing email is separate and is not collected by the waitlist form.</p>
      <H2>Why</H2>
      <p>We use waitlist details to contact you about Propler and to respond to your request. We do not sell personal information.</p>
      <H2>Who receives data</H2>
      <p>The waitlist is stored by the service that receives the form on {brand.domain}. We share personal information only where the law requires it, or with a provider that hosts or delivers this website.</p>
      <H2>Your rights</H2>
      <p>You may ask to access, correct or delete personal information, and you may object to processing. You may also complain to the Information Regulator. Send a request to {brand.supportEmail} or write to {brand.address}.</p>
      <H2>Retention</H2>
      <p>We keep waitlist details until you ask us to delete them, or until we no longer need them to contact you about this service.</p>
    </div>
  );
}
