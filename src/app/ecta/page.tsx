import { brand } from "@/config/brand";
import { H1, H2 } from "@/components/Heading";
import { Nap } from "@/components/Nap";
import { SiteJsonLd } from "@/components/SiteJsonLd";
import { pageMetadata } from "@/lib/page-meta";

export const metadata = pageMetadata({
  title: "ECTA disclosures",
  description: `Supplier information for ${brand.legalName} under the Electronic Communications and Transactions Act.`,
  path: "/ecta",
});

export default function EctaPage() {
  return (
    <div className="wrap">
      <SiteJsonLd />
      <H1>ECTA disclosures</H1>
      <p>Section 43 of the Electronic Communications and Transactions Act requires a supplier offering goods or services electronically to publish the information below.</p>
      <H2>Supplier</H2>
      <Nap />
      <p>Legal status: private company.</p>
      <p>Registration number: {brand.registrationNumber}</p>
      <p>VAT number: {brand.vatNumber}</p>
      <p>Website: https://{brand.domain}/</p>
      <H2>Membership and codes</H2>
      <p>{brand.name} is not a member of a self-regulatory or accreditation body for these services, and no code of conduct is published for this website.</p>
      <H2>How to reach us</H2>
      <p>Use the details above, or the <a href="/contact">contact form</a>. The support mailbox is not receiving mail yet.</p>
      <p>See the <a href="/privacy">privacy notice</a>, <a href="/terms">terms</a>, <a href="/refunds">refund policy</a> and <a href="/paia">PAIA manual</a>.</p>
    </div>
  );
}
