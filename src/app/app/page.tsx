import { SignInGate } from "@/components/SignInGate";
import { sql } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { requireCustomer } from "@/lib/require-customer";
import { roleFor } from "@/lib/roles";
import { getViewer } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AppHomePage() {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const orders = await sql<{ id: string; status: string; created_at: string }>(
    "select id, status, created_at from orders where customer_id = $1 order by created_at desc",
    [session.customer.id],
  );
  const companies = await sql<{ id: string; legal_name: string; status: string; sample: boolean }>(
    "select id, legal_name, status, sample from companies where customer_id = $1 order by created_at desc",
    [session.customer.id],
  );
  const role = roleFor(await getViewer());
  return (
    <div className="wrap">
      <h1>Your account</h1>
      <p>Signed in as {session.viewer.name || "account holder"}. Sample companies are labelled.</p>
      <div className="actions">
        <a className="btn btn-primary" href="/app/register/new">Start a registration</a>
        <a className="btn btn-secondary" href="/app/companies/existing">Add an existing company</a>
        {role === "admin" ? <a className="btn btn-secondary" href="/admin">Open back office</a> : null}
      </div>
      <h2>Orders</h2>
      {orders.length === 0 ? <p>No orders yet.</p> : (
        <ul>
          {orders.map((order) => (
            <li key={order.id}><a href={`/app/orders/${order.id}`}>{order.status}</a> · {formatDate(order.created_at)}</li>
          ))}
        </ul>
      )}
      <h2>Companies</h2>
      <ul>
        {companies.map((company) => (
          <li key={company.id}>
            <a href={`/app/companies/${company.id}`}>{company.legal_name}</a>
            {company.sample ? " · sample" : ""} · {company.status}
          </li>
        ))}
      </ul>
      <nav className="app-nav" aria-label="Account">
        <a href="/app">Home</a>
        <a href="/app/documents">Documents</a>
        <a href="/app/compliance">Compliance</a>
        <a href="/app/billing">Billing</a>
      </nav>
    </div>
  );
}
