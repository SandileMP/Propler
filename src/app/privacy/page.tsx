import { brand } from "@/config/brand";
import { H1, H2 } from "@/components/Heading";
import { SiteJsonLd } from "@/components/SiteJsonLd";
import { Nap } from "@/components/Nap";
import { pageMetadata } from "@/lib/page-meta";

export const metadata = {
  ...pageMetadata({
    title: "Privacy notice",
    description: "POPIA privacy notice for the Propler waitlist.",
    path: "/privacy",
  }),
  robots: { index: true, follow: true },
};

export default function PrivacyPage() {
  return (
    <div className="wrap">
      <SiteJsonLd />
      <H1>Privacy notice</H1>
      <p className="note">Effective on launch — draft, subject to review.</p>
      <p>Responsible party: {brand.legalName}, Reg No {brand.registrationNumber}, VAT No {brand.vatNumber}.</p>
      <Nap />
      <p>Information Officer: {brand.informationOfficer}, {brand.informationOfficerRole}. Contact the Information Officer at {brand.supportEmail}, on {brand.phone}, or through the <a href="/contact">contact form</a>.</p>
      <H2>Purpose</H2>
      <p>Waitlist details are used for launch updates. Contact-form details are used to reply. Account, order, document and billing records are used to deliver the service after launch. Personal data is never sold.</p>
      <H2>What we collect</H2>
      <p>Name, email address, optional phone number, optional service interests, consent choices, and the page you used. The contact form also collects your message. Signed-in testers may store company details, masked identity references, uploaded documents and payment references. Real identity documents wait until FIC registration is settled.</p>
      <p>When you join the waitlist, request the free guides, or sign up, we also store first-touch attribution: campaign tags from the landing link, a partner code if one was present, the referring site, the landing path, the time of that first visit, and an optional answer to how you heard about us. This uses a first-party cookie and session storage. It is not used for third-party advertising, and we do not store names or email addresses taken from a URL.</p>
      <H2>Consent</H2>
      <p>Waitlist, contact, marketing and cookie choices are logged separately. Analytics stay off unless you allow them in the cookie banner.</p>
      <H2>Where data is stored</H2>
      <p>Application data is stored in AWS Cape Town (af-south-1) when that environment is applied. The current private preview uses the hosting database.</p>
      <p>The support address is {brand.supportEmail}. Inbound mail for that address is planned in AWS Cape Town, with a short encrypted copy and a forward to the operator inbox. That forward leaves South Africa. WhatsApp messages go to {brand.phone} and are processed by WhatsApp. The support mailbox is not receiving mail yet.</p>
      <H2>Retention</H2>
      <p>Waitlist and contact records are kept for 730 days. Documents, audit records and privacy requests are kept for 1825 days, unless a deletion request is completed sooner.</p>
      <H2>Your choices</H2>
      <p>You may opt out of launch updates or ask us to delete your details through the <a href="/contact">contact form</a>. Signed-in customers can also open a privacy request for access, correction, deletion or objection. The operator queue aims to finish within 30 days. You may complain to the Information Regulator.</p>
    </div>
  );
}
