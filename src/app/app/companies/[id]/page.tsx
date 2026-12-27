import { SignInGate } from "@/components/SignInGate";
import { sql, sqlOne } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { taskLabel } from "@/config/catalogue";
import { requireCustomer } from "@/lib/require-customer";
import { H1, H2 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const { id } = await params;
  const company = await sqlOne<{ id: string; legal_name: string; registration_number: string | null; status: string; customer_id: string; sample: boolean }>(
    "select id, legal_name, registration_number, status, customer_id, sample from companies where id = $1",
    [id],
  );
  if (!company || company.customer_id !== session.customer.id) return <div className="wrap"><H1>Company not found</H1></div>;
  const tasks = await sql<{ id: string; kind: string; status: string; due_on: string | null }>(
    "select id, kind, status, due_on from compliance_tasks where company_id = $1 order by due_on nulls last",
    [id],
  );
  const items = await sql<{ title: string; due_on: string; status: string; notes: string }>(
    "select title, due_on, status, notes from compliance_items where company_id = $1 order by due_on",
    [id],
  );
  const subs = await sql<{ tier: string; status: string; product_kind: string; quantity: number }>(
    "select tier, status, product_kind, quantity from subscriptions where company_id = $1 and customer_id = $2 order by created_at desc",
    [id, session.customer.id],
  );
  return (
    <div className="wrap">
      <H1>{company.legal_name}</H1>
      {company.sample ? <p className="note">Sample company. Not a real registration.</p> : null}
      <p>{company.registration_number ?? "Registration number pending"} · {company.status}</p>
      {subs.length > 0 ? (
        <ul>
          {subs.map((sub) => (
            <li key={`${sub.product_kind}-${sub.tier}-${sub.status}`}>{sub.product_kind} · {sub.tier} · {sub.status}{sub.quantity > 1 ? ` · ${sub.quantity} seats` : ""}</li>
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
          <li key={task.id}><a href={`/app/companies/${id}/tasks/${task.id}`}>{taskLabel(task.kind)}</a> · {task.status}{task.due_on ? ` · ${formatDate(task.due_on)}` : ""}</li>
        ))}
      </ul>
      <H2>Deadlines</H2>
      <ul>
        {items.map((item) => (
          <li key={item.title}>{item.title} · {formatDate(item.due_on)} · {item.status}<br /><span className="muted">{item.notes}</span></li>
        ))}
      </ul>
    </div>
  );
}
