import type { Metadata } from "next";
import { AttributionFields } from "@/components/AttributionFields";
import { H1 } from "@/components/Heading";

export const metadata: Metadata = {
  title: "Log in",
  robots: { index: false, follow: false },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; sent?: string }> }) {
  const query = await searchParams;
  return (
    <div className="wrap">
      <H1>Log in</H1>
      <p>Enter your email address. Propler sends a sign-in link. The link expires in 20 minutes.</p>
      {query.sent ? <p className="ok">If that address can sign in, a link is on its way.</p> : null}
      {query.error ? <p className="error">{query.error}</p> : null}
      <form className="card" method="post" action="/api/auth/request">
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <AttributionFields />
        <button className="primary" type="submit">Email me a sign-in link</button>
      </form>
    </div>
  );
}
