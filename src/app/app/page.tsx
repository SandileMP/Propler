import { SignInGate } from "@/components/SignInGate";
import { listCompaniesByCustomer, listOrdersByCustomer } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { requireCustomer } from "@/lib/require-customer";
import { roleFor } from "@/lib/roles";
import { getViewer } from "@/lib/auth";
import { H1, H2 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function AppHomePage() {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const orders = await listOrdersByCustomer(session.customer.id);
  const companies = await listCompaniesByCustomer(session.customer.id);
  const role = roleFor(await getViewer());
  return (
    <div className="wrap">
      <H1>Your account</H1>
      <p>Signed in as {session.viewer.name || "account holder"}.</p>
      <div className="actions">
        <a className="btn btn-primary" href="/app/register/new">Start a registration</a>
        <a className="btn btn-secondary" href="/app/companies/existing">Add an existing company</a>
        {role === "admin" || role === "operator" ? <a className="btn btn-secondary" href="/admin">Open back office</a> : null}
      </div>
      <H2>Orders</H2>
      {orders.length === 0 ? <p>No orders yet.</p> : (
        <ul>
          {orders.map((order) => (
            <li key={order.id}><a href={`/app/orders/${order.id}`}>{String(order.status)}</a> · {formatDate(String(order.created_at ?? ""))}</li>
          ))}
        </ul>
      )}
      <H2>Companies</H2>
      <ul>
        {companies.map((company) => (
          <li key={company.id}>
            <a href={`/app/companies/${company.id}`}>{String(company.legal_name ?? "")}</a>
            {Boolean(company.sample) ? " · sample" : ""} · {String(company.status ?? "")}
          </li>
        ))}
      </ul>
      <nav className="app-nav" aria-label="Account">
        <a href="/app">Home</a>
        <a href="/app/documents">Documents</a>
        <a href="/app/compliance">Compliance</a>
        <a href="/app/billing">Billing</a>
        <a href="/app/privacy-requests">Privacy requests</a>
      </nav>
    </div>
  );
}
