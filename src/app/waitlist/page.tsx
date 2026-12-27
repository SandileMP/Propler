import type { Metadata } from "next";
import { isPrelaunch } from "@/config/launch";
import { absoluteUrl } from "@/config/origin";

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
      <h1>Join the waitlist</h1>
      <p>Tell us what you need. We will use these details only to contact you about this service.</p>
      {!isPrelaunch() ? <p className="note">Checkout is open. You can also <a href="/start">start a registration</a>.</p> : null}
      {params.saved ? <p className="ok" role="status">You are on the waitlist.</p> : null}
      {params.error ? <p className="error" role="alert">Enter your name, a valid email address and what you need.</p> : null}
      <form className="card" method="post" action="/api/waitlist">
        <div className="field">
          <label htmlFor="full_name">Name</label>
          <input id="full_name" name="full_name" autoComplete="name" required />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div className="field">
          <label htmlFor="need">What do you need?</label>
          <textarea id="need" name="need" required placeholder="For example: register a new company, or compliance for a company I already have" />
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
