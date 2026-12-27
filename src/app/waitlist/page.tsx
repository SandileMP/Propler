import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { isPrelaunch } from "@/config/launch";
import { absoluteUrl } from "@/config/origin";
import { ComingSoonNotice } from "@/components/ComingSoonNotice";
import { H1 } from "@/components/Heading";

export const metadata: Metadata = {
  title: "Join the waitlist",
  description: "Join the waitlist for company registration and compliance support.",
  alternates: { canonical: absoluteUrl("/waitlist") },
  robots: { index: false, follow: true },
};

export default async function WaitlistPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const params = await searchParams;
  return (
    <div className="wrap">
      <H1>Join the waitlist</H1>
      <ComingSoonNotice />
      <p>Leave an email address. Service interest is optional. We will use these details only to contact you about this service.</p>
      {!isPrelaunch() ? <p className="note">Checkout is open. You can also <a href="/start">start a registration</a>.</p> : null}
      {params.saved ? <p className="ok" role="status">You are on the waitlist.</p> : null}
      {params.error ? <p className="error" role="alert">Enter a valid email address.</p> : null}
      <form className="card" method="post" action="/api/waitlist">
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div className="field">
          <label htmlFor="need">Service interest (optional)</label>
          <textarea id="need" name="need" placeholder="For example: register a new company, or compliance for a company I already have" />
        </div>
        <div className="check">
          <input id="marketing" name="marketing" type="checkbox" value="yes" />
          <label htmlFor="marketing">Yes, send me marketing emails from {brand.name}. I can unsubscribe at any time.</label>
        </div>
        <div className="field" hidden>
          <label htmlFor="company_website">Company website</label>
          <input id="company_website" name="company_website" tabIndex={-1} autoComplete="off" />
        </div>
        <button className="primary" type="submit">Join the waitlist</button>
      </form>
      <p className="muted">Signed-in testers can open the <a href="/app/register/new">registration flow</a> and payment stub. That path is for testing while the public site stays in pre-launch.</p>
    </div>
  );
}
