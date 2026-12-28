import { SignInGate } from "@/components/SignInGate";
import { getCompany, listComplianceItems, listSubscriptionsByCompany, listTasksByCompany } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { taskLabel } from "@/config/catalogue";
import { requireCustomer } from "@/lib/require-customer";
import { H1, H2 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const { id } = await params;
  const company = await getCompany(id);
  if (!company || String(company.customer_id) !== session.customer.id) return <div className="wrap"><H1>Company not found</H1></div>;
  const tasks = [...(await listTasksByCompany(id))].sort((a, b) => {
    const left = a.due_on ? String(a.due_on) : "9999-12-31";
    const right = b.due_on ? String(b.due_on) : "9999-12-31";
    return left.localeCompare(right);
  });
  const items = [...(await listComplianceItems(id))].sort((a, b) => String(a.due_on ?? "").localeCompare(String(b.due_on ?? "")));
  const subs = (await listSubscriptionsByCompany(id)).filter((sub) => String(sub.customer_id) === session.customer.id);
  const registrationNumber = company.registration_number ? String(company.registration_number) : "";
  return (
    <div className="wrap">
      <H1>{String(company.legal_name ?? "")}</H1>
      {Boolean(company.sample) ? <p className="note">Sample company. Not a real registration.</p> : null}
      <p>{registrationNumber || "Registration number pending"} · {String(company.status ?? "")}</p>
      {subs.length > 0 ? (
        <ul>
          {subs.map((sub) => (
            <li key={`${String(sub.product_kind ?? "")}-${String(sub.tier ?? "")}-${String(sub.status ?? "")}`}>{String(sub.product_kind ?? "")} · {String(sub.tier ?? "")} · {String(sub.status ?? "")}{Number(sub.quantity ?? 0) > 1 ? ` · ${Number(sub.quantity)} seats` : ""}</li>
          ))}
        </ul>
      ) : null}
      <div className="actions">
        <a className="btn btn-secondary" href={`/app/companies/${id}/subscribe`}>Subscribe</a>
        <a className="btn btn-secondary" href={`/app/companies/${id}/domain-email`}>Domain and email</a>
      </div>
      <H2>Tasks</H2>
      <ul>
        {tasks.map((task) => (
          <li key={task.id}><a href={`/app/companies/${id}/tasks/${task.id}`}>{taskLabel(String(task.kind ?? ""))}</a> · {String(task.status ?? "")}{task.due_on ? ` · ${formatDate(String(task.due_on))}` : ""}</li>
        ))}
      </ul>
      <H2>Deadlines</H2>
      <ul>
        {items.map((item) => (
          <li key={String(item.title ?? item.id)}>{String(item.title ?? "")} · {formatDate(String(item.due_on ?? ""))} · {String(item.status ?? "")}<br /><span className="muted">{String(item.notes ?? "")}</span></li>
        ))}
      </ul>
    </div>
  );
}
