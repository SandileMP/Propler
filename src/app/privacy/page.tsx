import { brand } from "@/config/brand";
import { H1, H2 } from "@/components/Heading";
import { SiteJsonLd } from "@/components/SiteJsonLd";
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
      <p>Address: {brand.address}</p>
      <p>Phone: <a href={`tel:${brand.phoneE164}`}>{brand.phone}</a></p>
      <p>Information Officer: {brand.informationOfficer}, {brand.informationOfficerRole}. Contact the Information Officer through the <a href="/contact">contact form</a>.</p>
      <H2>Purpose</H2>
      <p>The purpose of the waitlist is launch updates only. Contact-form details are used to reply to your message and to handle an opt-out or deletion request. Personal data is never sold.</p>
      <H2>What we collect</H2>
      <p>Name, email address, optional phone number, optional service interests, your consent, and the page you used. The contact form also collects your message.</p>
      <H2>Where data is stored</H2>
      <p>Waitlist and contact details are stored in AWS Cape Town (af-south-1).</p>
      <H2>Your choices</H2>
      <p>You may opt out of launch updates or ask us to delete your details through the <a href="/contact">contact form</a>. You may also ask to access or correct personal information, and you may complain to the Information Regulator.</p>
    </div>
  );
}
