import { Forbidden, SignInGate } from "@/components/SignInGate";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { sql } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  if (!(await getViewer()).verified) return <SignInGate />;
  if (!(await requireStaff())) return <Forbidden />;
  const rows = await sql<{ actor_sub: string; action: string; detail: string; created_at: string; entity_type: string; entity_id: string; before_json: unknown; after_json: unknown }>(
    "select actor_sub, action, detail, created_at, entity_type, entity_id, before_json, after_json from audit_events order by created_at desc limit 200",
  );
  return (
    <div className="wrap">
      <H1>Audit log</H1>
      <p>Append-only. Each row records who, what, when, and the before and after values.</p>
      <ul>{rows.map((row) => <li key={row.created_at + row.action + row.entity_id}>{formatDateTime(row.created_at)} · {row.actor_sub} · {row.action} · {row.entity_type} {row.entity_id} · {row.detail}<br /><span className="small">before {JSON.stringify(row.before_json)} · after {JSON.stringify(row.after_json)}</span></li>)}</ul>
    </div>
  );
}
