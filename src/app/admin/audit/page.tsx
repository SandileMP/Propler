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
  const rows = await sql<{ actor_sub: string; action: string; detail: string; created_at: string }>(
    "select actor_sub, action, detail, created_at from audit_events order by created_at desc limit 200",
  );
  return (
    <div className="wrap">
      <H1>Audit log</H1>
      <ul>{rows.map((row) => <li key={row.created_at + row.action}>{formatDateTime(row.created_at)} · {row.action} · {row.detail}</li>)}</ul>
    </div>
  );
}
