import { brand } from "@/config/brand";
import { checkoutEnabled } from "@/config/launch";
import { H1, H2 } from "@/components/Heading";
import { SiteJsonLd } from "@/components/SiteJsonLd";
import { Nap } from "@/components/Nap";
import { pageMetadata } from "@/lib/page-meta";

export const metadata = {
  ...pageMetadata({
    title: "Terms and conditions",
    description: "Terms for the Propler waitlist and content site.",
    path: "/terms",
  }),
  robots: { index: true, follow: true },
};

export default function TermsPage() {
  return (
    <div className="wrap">
      <SiteJsonLd />
      <H1>Terms and conditions</H1>
      <p className="note">Effective on launch — draft, subject to review.</p>
      <p>{brand.legalName}, Reg No {brand.registrationNumber}, VAT No {brand.vatNumber}, operates this website. It is a private service and is not CIPC, SARS or any other government body.</p>
      {checkoutEnabled() ? (
        <>
          <H2>Checkout</H2>
          <p>Public checkout is open. Payment is taken through Paystack. An operator reviews identity documents before filing. Nothing is submitted to CIPC automatically.</p>
        </>
      ) : (
        <>
          <H2>Launching soon</H2>
          <p>Propler is launching soon. This website is a waitlist and content site. Joining the waitlist does not create an order, a filing mandate or a payment obligation.</p>
        </>
      )}
      <H2>Prices</H2>
      <p>{checkoutEnabled() ? "Prices shown are launch pricing. Payment is taken through Paystack." : "Prices shown are launch pricing. Checkout opens soon. No payment is taken on this website."}</p>
      <H2>Information</H2>
      <p>Guides are general information, not legal, tax or credit advice. CIPC, SARS and other authorities decide official filings. We do not guarantee an approval time. Any timing we mention is a target only.</p>
      <H2>Contact</H2>
      <Nap />
      <p>Questions about these terms can be sent to {brand.supportEmail}, on {brand.phone}, or through the <a href="/contact">contact form</a>.</p>
      <p>These terms are governed by the law of South Africa.</p>
    </div>
  );
}
