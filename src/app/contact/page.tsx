import { brand } from "@/config/brand";
import { ContactForm } from "@/components/ContactForm";
import { H1 } from "@/components/Heading";
import { SiteJsonLd } from "@/components/SiteJsonLd";
import { pageMetadata } from "@/lib/page-meta";

export const metadata = pageMetadata({
  title: "Contact",
  description: "Contact Propler in Pretoria East.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <div className="wrap">
      <SiteJsonLd />
      <H1>Contact</H1>
      <p>{brand.legalName} · Reg No {brand.registrationNumber} · VAT No {brand.vatNumber}</p>
      <p>Address: {brand.streetAddress}, {brand.addressLocality}, {brand.postalCode}</p>
      <p>Phone: <a href={`tel:${brand.phoneE164}`}>{brand.phone}</a></p>
      <p>WhatsApp: <a href={brand.whatsappUrl}>{brand.phone}</a></p>
      <p>{brand.name} is a private service and is not affiliated with CIPC, BizPortal, SARS or National Treasury.</p>
      <p>Please do not send identity documents through this form or by chat.</p>
      <ContactForm />
    </div>
  );
}
