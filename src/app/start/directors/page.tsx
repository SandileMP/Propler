import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { checkoutEnabled } from "@/config/launch";
import { SignInGate } from "@/components/SignInGate";
import { getOrCreateDraft } from "@/lib/checkout";
import { requireCustomer } from "@/lib/require-customer";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Directors", robots: { index: false, follow: false } };

export default async function DirectorsPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!checkoutEnabled()) redirect("/waitlist");
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const draft = await getOrCreateDraft(session.customer.id);
  const director = draft.directors[0];
  const params = await searchParams;
  return (
    <div className="wrap">
      <H1>Directors</H1>
      <ol className="steps">
        <li><a href="/start">1. Company name</a></li>
        <li className="current">2. Directors</li>
        <li>3. Review and pay</li>
      </ol>
      {params.error ? <p className="error" role="alert">{params.error}</p> : null}
      <form className="card" method="post" action="/api/checkout/directors" encType="multipart/form-data">
        <div className="field">
          <label htmlFor="fullName">Full name</label>
          <input id="fullName" name="fullName" defaultValue={director?.fullName ?? ""} required />
        </div>
        <div className="field">
          <label htmlFor="idKind">Identity document</label>
          <select id="idKind" name="idKind" defaultValue={director?.idKind ?? "sa_id"}>
            <option value="sa_id">South African ID</option>
            <option value="passport">Passport</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="idNumber">ID or passport number</label>
          <input id="idNumber" name="idNumber" defaultValue={director?.idNumber ?? ""} required autoComplete="off" />
          <p className="hint">Enter the director ID or passport number. A South African ID must pass the 13-digit checksum. This form does not contact Home Affairs.</p>
        </div>
        <div className="field">
          <label htmlFor="email">Director email</label>
          <input id="email" name="email" type="email" defaultValue={director?.email ?? ""} required />
        </div>
        <div className="field">
          <label htmlFor="mobile">Director mobile</label>
          <input id="mobile" name="mobile" defaultValue={director?.mobile ?? ""} required />
        </div>
        <div className="field">
          <label htmlFor="address">Director address</label>
          <textarea id="address" name="address" defaultValue={director?.address ?? ""} required />
        </div>
        <div className="field">
          <label htmlFor="registered_address">Registered address</label>
          <textarea id="registered_address" name="registered_address" defaultValue={draft.registered_address} />
        </div>
        <div className="check">
          <input id="reuse" name="reuse" type="checkbox" value="yes" />
          <label htmlFor="reuse">Use the director address as the registered address</label>
        </div>
        <p>The first director is the initial shareholder unless you change the shareholding later. v1 checkout captures one director; further directors can be added by support during the pilot.</p>
        <p>Upload the director ID, a selfie, and proof of address. An operator reviews these documents before filing. Do not send a CSD password or one-time PIN.</p>
        <div className="field">
          <label htmlFor="id_copy">ID copy (PDF, JPEG or PNG, up to 2 MB)</label>
          <input id="id_copy" name="id_copy" type="file" accept=".pdf,image/jpeg,image/png" required />
        </div>
        <div className="field">
          <label htmlFor="selfie">Selfie (JPEG or PNG, up to 2 MB)</label>
          <input id="selfie" name="selfie" type="file" accept="image/jpeg,image/png" required />
        </div>
        <div className="field">
          <label htmlFor="proof_of_address">Proof of address (PDF, JPEG or PNG, up to 2 MB)</label>
          <input id="proof_of_address" name="proof_of_address" type="file" accept=".pdf,image/jpeg,image/png" required />
        </div>
        <button className="primary" type="submit">Save and continue</button>
      </form>
    </div>
  );
}
