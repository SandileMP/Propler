import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { absoluteUrl } from "@/config/origin";
import { H1, H2 } from "@/components/Heading";

export const metadata: Metadata = {
  title: "Terms and conditions",
  description: "Terms for using the Propler website and waitlist.",
  alternates: { canonical: absoluteUrl("/terms") },
  robots: { index: true, follow: true },
};

export default function TermsPage() {
  return (
    <div className="wrap">
      <H1>Terms and conditions</H1>
      <p>{brand.legalName}, Reg No {brand.registrationNumber}, VAT No {brand.vatNumber}, operates this website. It is a private service and is not CIPC, SARS or any other government body.</p>
      <p>Address: {brand.address}. Phone: {brand.phone}. Email: {brand.supportEmail}.</p>
      <H2>Waitlist</H2>
      <p>This website is a public information site and waitlist. Joining the waitlist does not create an order, a filing mandate or a payment obligation. We will contact you about the service only if you ask us to.</p>
      <H2>Prices</H2>
      <p>Prices shown on this website are provisional and indicative. They are not a final offer. Checkout is closed. No payment is taken on this website.</p>
      <H2>Information</H2>
      <p>Guides on this website are general information, not legal, tax or credit advice. CIPC, SARS and other authorities decide official filings and registrations. We do not guarantee an approval time.</p>
      <H2>Contact</H2>
      <p>Questions about these terms can be sent to {brand.supportEmail} or by phone or WhatsApp on {brand.phone}.</p>
      <p>These terms are governed by the law of South Africa.</p>
    </div>
  );
}
