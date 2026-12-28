import { Forbidden, SignInGate } from "@/components/SignInGate";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { listAudit } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

function text(value: unknown): string {
  return value == null ? "" : String(value);
}

export default async function AdminAuditPage() {
  if (!(await getViewer()).verified) return <SignInGate />;
  if (!(await requireStaff())) return <Forbidden />;
  const rows = await listAudit(200);
  return (
    <div className="wrap">
      <H1>Audit log</H1>
      <p>Append-only. Each row records who, what, when, and the before and after values.</p>
      <ul>{rows.map((row) => <li key={text(row.id) || text(row.created_at) + text(row.action) + text(row.entity_id)}>{formatDateTime(text(row.created_at))} · {text(row.actor_sub)} · {text(row.action)} · {text(row.entity_type)} {text(row.entity_id)} · {text(row.detail)}<br /><span className="small">before {JSON.stringify(row.before_json)} · after {JSON.stringify(row.after_json)}</span></li>)}</ul>
    </div>
  );
}
