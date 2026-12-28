import { SignInGate } from "@/components/SignInGate";
import { listCompaniesByCustomer, listComplianceItems, listSubscriptionsByCustomer } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { requireCustomer } from "@/lib/require-customer";
import { H1, H2 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function AppCompliancePage() {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const companies = await listCompaniesByCustomer(session.customer.id);
  const companyName = new Map(companies.map((company) => [String(company.id), String(company.legal_name ?? "")]));
  const rows = [];
  for (const company of companies) {
    const items = await listComplianceItems(String(company.id));
    for (const item of items) {
      rows.push({
        legal_name: String(company.legal_name ?? ""),
        title: String(item.title ?? ""),
        due_on: String(item.due_on ?? ""),
        status: String(item.status ?? ""),
      });
    }
  }
  rows.sort((a, b) => a.due_on.localeCompare(b.due_on));
  const subs = (await listSubscriptionsByCustomer(session.customer.id)).map((sub) => ({
    legal_name: companyName.get(String(sub.company_id ?? "")) ?? "",
    tier: String(sub.tier ?? ""),
    status: String(sub.status ?? ""),
    product_kind: String(sub.product_kind ?? ""),
    created_at: String(sub.created_at ?? ""),
  }));
  subs.sort((a, b) => a.legal_name.localeCompare(b.legal_name) || b.created_at.localeCompare(a.created_at));
  return (
    <div className="wrap">
      <H1>Compliance calendar</H1>
      <p>Dates marked draft must be confirmed against the current filing rules. Reminders do not file anything.</p>
      <H2>Subscription status</H2>
      {subs.length === 0 ? <p>No subscription on this account.</p> : (
        <ul>
          {subs.map((sub) => (
            <li key={`${sub.legal_name}-${sub.product_kind}-${sub.tier}-${sub.status}`}>
              {sub.legal_name}: {sub.product_kind === "compliance" ? (sub.tier === "plus" ? "Plus" : "Base") : sub.product_kind} · {sub.status}
              {sub.status === "past_due" ? " · entitlements paused until the renewal charge succeeds" : ""}
              {sub.status === "cancelled" ? " · subscription disabled" : ""}
            </li>
          ))}
        </ul>
      )}
      <H2>Deadlines</H2>
      <ul>
        {rows.map((row) => (
          <li key={`${row.legal_name}-${row.title}`}>{row.legal_name}: {row.title} · {formatDate(row.due_on)} · {row.status}</li>
        ))}
      </ul>
      <p><a href="/api/compliance-ics">Download calendar file</a></p>
    </div>
  );
}
