import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { absoluteUrl } from "@/config/origin";
import { H1, H2 } from "@/components/Heading";

export const metadata: Metadata = {
  title: "Refund and cancellation policy",
  description: "Refund and cancellation policy for Propler.",
  alternates: { canonical: absoluteUrl("/refunds") },
  robots: { index: true, follow: true },
};

export default function RefundsPage() {
  return (
    <div className="wrap">
      <H1>Refund and cancellation policy</H1>
      <p className="note">Effective on launch — draft, subject to review.</p>
      <p>{brand.legalName}, Reg No {brand.registrationNumber}, VAT No {brand.vatNumber}.</p>
      <H2>No payments yet</H2>
      <p>Propler is launching soon. No payments are taken on this website, and joining the waitlist does not create a charge.</p>
      <H2>When checkout opens</H2>
      <p>Before checkout opens, this policy will set out how refunds and cancellations work for company registration, compliance plans, domains and business email. The confirmed terms will be shown before you pay.</p>
      <p>The future policy will cover:</p>
      <ul>
        <li>What happens if you cancel before a filing is submitted.</li>
        <li>What happens if CIPC rejects a name or an application.</li>
        <li>Which government fees, once paid to CIPC or another authority, cannot be recovered from that authority.</li>
        <li>How to cancel an annual compliance plan, and whether a part-year refund applies.</li>
        <li>How domain and email charges are handled if a domain cannot be registered.</li>
      </ul>
      <p>Until those terms are confirmed, do not treat this draft as a promise of a refund amount or a cancellation right beyond the law that applies.</p>
      <p>Questions can be sent through the <a href="/contact">contact form</a>.</p>
    </div>
  );
}
