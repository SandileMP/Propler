import { brand } from "@/config/brand";
import { googleAdsEnabled } from "@/config/ads";
import { H1, H2 } from "@/components/Heading";
import { SiteJsonLd } from "@/components/SiteJsonLd";
import { Nap } from "@/components/Nap";
import { pageMetadata } from "@/lib/page-meta";

export const dynamic = "force-dynamic";

export const metadata = {
  ...pageMetadata({
    title: "Privacy notice",
    description: "POPIA privacy notice for Propler company registration and compliance.",
    path: "/privacy",
  }),
  robots: { index: true, follow: true },
};

export default function PrivacyPage() {
  const ads = googleAdsEnabled();
  return (
    <div className="wrap">
      <SiteJsonLd />
      <H1>Privacy notice</H1>
      <p>Responsible party: {brand.legalName}, Reg No {brand.registrationNumber}, VAT No {brand.vatNumber}.</p>
      <Nap />
      <p>Information Officer: {brand.informationOfficer}, {brand.informationOfficerRole}. Contact the Information Officer at {brand.supportEmail}, on {brand.phone}, or through the <a href="/contact">contact form</a>.</p>
      <H2>Purpose</H2>
      <p>Waitlist details are used for service updates. Contact-form details are used to reply. Account, order, document and billing records are used to deliver company registration and compliance. Personal data is never sold.</p>
      <H2>What we collect</H2>
      <p>Name, email address, optional phone number, optional service interests, consent choices, and the page you used. The contact form also collects your message. Signed-in customers store company details, masked identity references, uploaded identity documents and payment references. Propler is registered with the Financial Intelligence Centre. Identity documents are used for the customer due diligence that registration requires.</p>
      <p>When you join the waitlist, request the free guides, or sign up, we also store first-touch attribution: campaign tags from the landing link, a partner code if one was present, the referring site, the landing path, the time of that first visit, and an optional answer to how you heard about us. Google click identifiers, when present on the landing link, are stored with that first visit. This uses a first-party cookie and session storage. We do not store names or email addresses taken from a URL.</p>
      {ads ? (
        <>
          <H2>Google Ads measurement</H2>
          <p>If you allow advertising measurement, Propler uses Google Ads to measure whether a registration payment, a registration start, or a waitlist or guide sign-up followed an ad click. The lawful basis is your consent. Advertising measurement stays off until you allow it in the cookie banner or on the <a href="/cookie-choices">cookie choices</a> page.</p>
          <p>With that consent, enhanced conversions may send a normalised email address and, when we have one, a phone number in E.164 format to Google. Google hashes those values. We do not send identity numbers, selfies or identity documents, and we do not put personal data in URLs or campaign tags.</p>
          <p>Ad personalisation is a separate opt-in and stays off unless you agree to it. Google acts as an operator for this measurement. You can withdraw consent at any time from cookie choices. Withdrawal stops further advertising measurement. Conversion records kept for reconciliation follow the order retention period below.</p>
        </>
      ) : null}
      <H2>Consent</H2>
      <p>Waitlist, contact, marketing and cookie choices are logged separately. Analytics and advertising measurement stay off unless you allow them. Ad personalisation stays off unless you agree to it separately.</p>
      <H2>Where data is stored</H2>
      <p>Application data is stored in AWS Cape Town (af-south-1).</p>
      <p>The support address is {brand.supportEmail}. Inbound mail for that address is planned in AWS Cape Town, with a short encrypted copy and a forward to the operator inbox. That forward leaves South Africa. WhatsApp messages go to {brand.phone} and are processed by WhatsApp.</p>
      <H2>Retention</H2>
      <p>Waitlist and contact records are kept for 730 days. Documents, audit records, order records and privacy requests are kept for 1825 days, unless a deletion request is completed sooner.</p>
      <H2>Your choices</H2>
      <p>You may opt out of updates or ask us to delete your details through the <a href="/contact">contact form</a>. You can change cookie choices at any time from <a href="/cookie-choices">cookie choices</a>. Signed-in customers can also open a privacy request for access, correction, deletion or objection. The operator queue aims to finish within 30 days. You may complain to the Information Regulator.</p>
    </div>
  );
}
