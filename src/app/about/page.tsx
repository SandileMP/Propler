import { brand } from "@/config/brand";
import { SiteJsonLd } from "@/components/SiteJsonLd";
import { H1 } from "@/components/Heading";
import { pageMetadata } from "@/lib/page-meta";

export const metadata = pageMetadata({
  title: "About",
  description: `${brand.name} helps founders start, run and grow a South African business.`,
  path: "/about",
});

export default function AboutPage() {
  return (
    <div className="wrap">
      <SiteJsonLd />
      <H1>About {brand.name}</H1>
      <p>{brand.name} helps founders start a business, run it and stay compliant, and prepare to grow. The prep is automated and our team submits the filings after the customer approves them.</p>
      <p>{brand.name} is a private business. It is not affiliated with CIPC, BizPortal, SARS or National Treasury.</p>
      <p>Legal entity: {brand.legalName}</p>
      <p>Registration number: {brand.registrationNumber}</p>
      <p>VAT number: {brand.vatNumber}</p>
      <p>Address: {brand.address}</p>
    </div>
  );
}
