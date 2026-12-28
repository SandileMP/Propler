import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { checkoutEnabled } from "@/config/launch";
import { pricing } from "@/config/pricing";
import { SignInGate } from "@/components/SignInGate";
import { Placeholder } from "@/components/Placeholder";
import { draftTotal, getOrCreateDraft } from "@/lib/checkout";
import { rand } from "@/lib/format";
import { requireCustomer } from "@/lib/require-customer";
import { H1, H2 } from "@/components/Heading";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Review and pay", robots: { index: false, follow: false } };

export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ error?: string; verified?: string }> }) {
  if (!checkoutEnabled()) redirect("/waitlist");
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const draft = await getOrCreateDraft(session.customer.id);
  const totals = draftTotal(draft);
  const params = await searchParams;
  const director = draft.directors[0];
  return (
    <div className="wrap">
      <H1>Review and pay</H1>
      <ol className="steps">
        <li><a href="/start">1. Company name</a></li>
        <li><a href="/start/directors">2. Directors</a></li>
        <li className="current">3. Review and pay</li>
      </ol>
      {params.error ? <p className="error" role="alert">{params.error}</p> : null}
      <section className="card">
        <H2>Summary</H2>
        <p>Names: {draft.with_name ? draft.names.join(", ") || "None" : "Register without a name"}</p>
        <p>Activity: {draft.business_activity}</p>
        <p>Director: {director?.fullName ?? "Missing"}</p>
        <p>Registered address: {draft.registered_address}</p>
        <p><a href="/start">Edit names</a> · <a href="/start/directors">Edit directors</a></p>
      </section>
      <section className="card">
        <H2>Fees</H2>
        <table>
          <tbody>
            {totals.lines.map((line) => (
              <tr key={line.id}><td>{line.label}</td><td className="price">{rand(line.amountZar)}</td></tr>
            ))}
            <tr><th scope="row">Total</th><td className="price">{rand(totals.totalZar)}</td></tr>
          </tbody>
        </table>
        <Placeholder>{pricing.registration.feeSplitNote}</Placeholder>
        <Placeholder>{pricing.vat.treatment}</Placeholder>
      </section>
      <form className="card" method="post" action="/api/checkout/verify-contact">
        <H2>Contact verification</H2>
        <p>We email a one-time code to confirm the contact address. Enter that code below.</p>
        <button className="primary" type="submit" formAction="/api/checkout/send-code">Email me a code</button>
        <div className="field">
          <label htmlFor="contact_email">Contact email</label>
          <input id="contact_email" name="contact_email" type="email" defaultValue={draft.contact_email || session.viewer.email} required />
        </div>
        <div className="field">
          <label htmlFor="contact_mobile">Contact mobile</label>
          <input id="contact_mobile" name="contact_mobile" defaultValue={draft.contact_mobile} required />
        </div>
        <div className="field">
          <label htmlFor="otp">One-time code</label>
          <input id="otp" name="otp" inputMode="numeric" autoComplete="one-time-code" required />
        </div>
        <button className="primary" type="submit">Verify contact</button>
        {draft.contact_verified || params.verified ? <p className="ok">Contact verified.</p> : null}
      </form>
      <form className="card" method="post" action="/api/checkout/pay">
        <H2>Optional add-ons</H2>
        <div className="check">
          <input id="add_compliance" name="add_compliance" type="checkbox" value="yes" defaultChecked={draft.add_compliance} />
          <label htmlFor="add_compliance">Add {pricing.tiers.base.name} — R{pricing.tiers.base.annualZar}/year</label>
        </div>
        <div className="check">
          <input id="add_email" name="add_email" type="checkbox" value="yes" defaultChecked={draft.email_users > 0} />
          <label htmlFor="add_email">Request business email — R{pricing.email.perUserMonthlyZar} per user per month</label>
        </div>
        <div className="field">
          <label htmlFor="domain_name">Preferred .co.za domain</label>
          <input id="domain_name" name="domain_name" defaultValue={draft.domain_name} />
        </div>
        <div className="check">
          <input id="terms" name="terms" type="checkbox" value="yes" required />
          <label htmlFor="terms">I accept the <a href="/legal/terms">draft terms</a> and have read the <a href="/legal/privacy">privacy notice</a> and <a href="/legal/refunds">draft refund policy</a>.</label>
        </div>
        <div className="check">
          <input id="marketing" name="marketing" type="checkbox" value="yes" />
          <label htmlFor="marketing">Optional: send me marketing email. This is separate from the service.</label>
        </div>
        <p>Payment is collected by Paystack. An operator reviews the uploaded identity documents before filing. Nothing is submitted to CIPC automatically.</p>
        <button className="primary" type="submit">Pay {rand(totals.totalZar)}</button>
      </form>
    </div>
  );
}
