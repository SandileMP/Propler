import { emailPriceLabel, pricing, shownZar } from "@/config/pricing";
import { SignInGate } from "@/components/SignInGate";
import { sql } from "@/lib/db";
import { requireCustomer } from "@/lib/require-customer";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function DomainEmailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const { id } = await params;
  const domains = await sql<{ domain_name: string; status: string; registrant_name: string }>(
    "select domain_name, status, registrant_name from domains where company_id = $1 and customer_id = $2 order by created_at desc",
    [id, session.customer.id],
  );
  return (
    <div className="wrap">
      <H1>Domain and business email</H1>
      <p>{emailPriceLabel()}. The customer remains the registrant. Public checkout stays closed until launch.</p>
      {domains.length > 0 ? (
        <ul>
          {domains.map((domain) => (
            <li key={domain.domain_name}>{domain.domain_name} · {domain.status} · registrant {domain.registrant_name}</li>
          ))}
        </ul>
      ) : <p>No domain request yet.</p>}
      <form className="card" method="post" action="/api/domain-email">
        <input type="hidden" name="company_id" value={id} />
        <div className="field"><label htmlFor="domain">Desired .co.za domain</label><input id="domain" name="domain" required defaultValue="synthetic-karoo.co.za" /></div>
        <div className="field"><label htmlFor="mailbox">Mailbox name</label><input id="mailbox" name="mailbox" required defaultValue="hello" /></div>
        <div className="field"><label htmlFor="email_users">Email seats</label><input id="email_users" name="email_users" type="number" min={0} max={20} defaultValue={1} /></div>
        <p>Domain {shownZar(pricing.email.domainAnnualZar, "/year")}. Email {shownZar(pricing.email.perUserMonthlyZar, " per user per month")}.</p>
        <button className="primary" type="submit">Check availability and continue</button>
      </form>
    </div>
  );
}
