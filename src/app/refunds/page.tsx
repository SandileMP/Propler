import { brand } from "@/config/brand";
import { checkoutEnabled } from "@/config/launch";
import { H1, H2 } from "@/components/Heading";
import { SiteJsonLd } from "@/components/SiteJsonLd";
import { Nap } from "@/components/Nap";
import { pageMetadata } from "@/lib/page-meta";

export const dynamic = "force-dynamic";

export const metadata = {
  ...pageMetadata({
    title: "Refund and cancellation policy",
    description: "Refund and cancellation policy for Propler.",
    path: "/refunds",
  }),
  robots: { index: true, follow: true },
};

export default function RefundsPage() {
  const open = checkoutEnabled();
  return (
    <div className="wrap">
      <SiteJsonLd />
      <H1>Refund and cancellation policy</H1>
      <p>{brand.legalName}, Reg No {brand.registrationNumber}, VAT No {brand.vatNumber}.</p>
      <Nap />
      {open ? (
        <>
          <H2>Checkout is open</H2>
          <p>Public checkout is open. Payment is taken through Paystack. The amount and the refund terms for that order are shown before you pay. Joining the waitlist does not create a charge.</p>
          <H2>Refunds and cancellations</H2>
          <p>Ask for a refund or cancellation through the contact form or your account. An operator records an approved refund against the payment. Government fees, once paid to CIPC or another authority, cannot be recovered from that authority.</p>
          <ul>
            <li>If you cancel before a filing is submitted, contact us and we will confirm what can still be stopped.</li>
            <li>If CIPC rejects a name or an application, we will tell you what happens next for that order.</li>
            <li>Annual compliance plans can be cancelled from the account. Ask us whether a part-year refund applies to your plan.</li>
            <li>If a domain cannot be registered, contact us about that domain and email charge.</li>
          </ul>
        </>
      ) : (
        <>
          <H2>No payments yet</H2>
          <p>Propler is launching soon. No payments are taken on this website, and joining the waitlist does not create a charge.</p>
          <H2>When checkout opens</H2>
          <p>Before checkout opens, this policy will set out how refunds and cancellations work for company registration, compliance plans, domains and business email. The confirmed terms will be shown before you pay.</p>
        </>
      )}
      <p>Questions can be sent through the <a href="/contact">contact form</a>.</p>
    </div>
  );
}
