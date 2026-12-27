import { brand } from "@/config/brand";
import { ContactForm } from "@/components/ContactForm";
import { H1 } from "@/components/Heading";
import { SiteJsonLd } from "@/components/SiteJsonLd";
import { pageMetadata } from "@/lib/page-meta";

export const metadata = pageMetadata({
  title: "Contact",
  description: "Contact Propler through the contact form.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <div className="wrap">
      <SiteJsonLd />
      <H1>Contact</H1>
      <p>{brand.legalName} · Reg No {brand.registrationNumber}</p>
      <p>{brand.name} is a private service and is not affiliated with CIPC or SARS.</p>
      <p>Please do not send identity documents through this form or by chat.</p>
      <ContactForm />
    </div>
  );
}
