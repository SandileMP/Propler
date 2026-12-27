import { brand } from "@/config/brand";
import { ContactForm } from "@/components/ContactForm";
import { H1 } from "@/components/Heading";
import { Nap } from "@/components/Nap";
import { SiteJsonLd } from "@/components/SiteJsonLd";
import { pageMetadata } from "@/lib/page-meta";

export const metadata = pageMetadata({
  title: "Contact",
  description: `Contact ${brand.name} by email, phone, WhatsApp or the contact form.`,
  path: "/contact",
});

export default function ContactPage() {
  return (
    <div className="wrap">
      <SiteJsonLd />
      <H1>Contact</H1>
      <p>{brand.legalName} · Reg No {brand.registrationNumber}</p>
      <Nap />
      <p>{brand.name} is a private service and is not affiliated with CIPC or SARS.</p>
      <p>The support mailbox is not receiving mail yet. Use the contact form until inbound delivery is switched on.</p>
      <p>Please do not send identity documents through this form, by email or by chat.</p>
      <ContactForm />
    </div>
  );
}
