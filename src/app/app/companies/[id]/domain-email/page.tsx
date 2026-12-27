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
  const domains = await sql<{ domain_name: string; status: string; registrant_name: string; dns_notes: string }>(
    "select domain_name, status, registrant_name, dns_notes from domains where company_id = $1 and customer_id = $2 order by created_at desc",
    [id, session.customer.id],
  );
  return (
    <div className="wrap">
      <H1>Domain and business email</H1>
      <p>{emailPriceLabel()}. The customer remains the registrant. Availability is a placeholder check until a registrar is connected. After payment, an operator registers the domain, publishes DNS and creates mailboxes by hand. Public checkout stays closed until launch.</p>
      {domains.length > 0 ? (
        <ul>
          {domains.map((domain) => (
            <li key={domain.domain_name}>{domain.domain_name} · {statusLabel(domain.status)} · registrant {domain.registrant_name}{domain.dns_notes ? ` · ${domain.dns_notes}` : ""}</li>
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
      <p className="small">DNS steps after registration: point the domain at the chosen mail host, publish SPF, DKIM and DMARC, then create the mailbox. An operator records each step. Nothing is registered automatically.</p>
    </div>
  );
}

function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    requested: "Requested. Waiting for an operator.",
    paid: "Paid. Waiting for registration.",
    registering_domain: "Operator is registering the domain.",
    configuring_dns: "Operator is setting DNS.",
    creating_mailboxes: "Operator is creating mailboxes.",
    active: "Domain and mailbox are ready.",
    failed: "The request needs attention.",
  };
  return labels[status] ?? status;
}
