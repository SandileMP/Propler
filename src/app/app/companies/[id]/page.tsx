import { SignInGate } from "@/components/SignInGate";
import { sql, sqlOne } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { taskLabel } from "@/config/catalogue";
import { requireCustomer } from "@/lib/require-customer";

export const dynamic = "force-dynamic";

export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const { id } = await params;
  const company = await sqlOne<{ id: string; legal_name: string; registration_number: string | null; status: string; customer_id: string; sample: boolean }>(
    "select id, legal_name, registration_number, status, customer_id, sample from companies where id = $1",
    [id],
  );
  if (!company || company.customer_id !== session.customer.id) return <div className="wrap"><h1>Company not found</h1></div>;
  const tasks = await sql<{ id: string; kind: string; status: string; due_on: string | null }>(
    "select id, kind, status, due_on from compliance_tasks where company_id = $1 order by due_on nulls last",
    [id],
  );
  const items = await sql<{ title: string; due_on: string; status: string; notes: string }>(
    "select title, due_on, status, notes from compliance_items where company_id = $1 order by due_on",
    [id],
  );
  return (
    <div className="wrap">
      <h1>{company.legal_name}</h1>
      {company.sample ? <p className="note">Sample company. Not a real registration.</p> : null}
      <p>{company.registration_number ?? "Registration number pending"} · {company.status}</p>
      <div className="actions">
        <a className="btn btn-secondary" href={`/app/companies/${id}/subscribe`}>Subscribe</a>
        <a className="btn btn-secondary" href={`/app/companies/${id}/domain-email`}>Domain and email</a>
      </div>
      <h2>Tasks</h2>
      <ul>
        {tasks.map((task) => (
          <li key={task.id}><a href={`/app/companies/${id}/tasks/${task.id}`}>{taskLabel(task.kind)}</a> · {task.status}{task.due_on ? ` · ${formatDate(task.due_on)}` : ""}</li>
        ))}
      </ul>
      <h2>Deadlines</h2>
      <ul>
        {items.map((item) => (
          <li key={item.title}>{item.title} · {formatDate(item.due_on)} · {item.status}<br /><span className="muted">{item.notes}</span></li>
        ))}
      </ul>
    </div>
  );
}
