import { brand } from "@/config/brand";
import { H1 } from "@/components/Heading";
import { SiteJsonLd } from "@/components/SiteJsonLd";
import { Nap } from "@/components/Nap";
import { pageMetadata } from "@/lib/page-meta";

export const metadata = pageMetadata({
  title: "PAIA manual",
  description: "PAIA contact details for Propler.",
  path: "/paia",
});

export default function PaiaPage() {
  return (
    <div className="wrap">
      <SiteJsonLd />
      <H1>PAIA manual</H1>
      <p>The full PAIA manual for {brand.legalName} is not published yet.</p>
      <p>{brand.legalName}, Reg No {brand.registrationNumber}, VAT No {brand.vatNumber}.</p>
      <Nap />
      <p>Until the manual is published, send a PAIA request to {brand.supportEmail}, on {brand.phone}, or through the <a href="/contact">contact form</a> and include enough detail for us to identify the record you want.</p>
    </div>
  );
}
