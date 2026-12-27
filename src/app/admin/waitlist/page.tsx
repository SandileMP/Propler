import { Forbidden, SignInGate } from "@/components/SignInGate";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { sql } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function WaitlistAdminPage() {
  if (!(await getViewer()).verified) return <SignInGate />;
  if (!(await requireStaff())) return <Forbidden />;
  const rows = await sql<{ full_name: string; email: string; need: string; created_at: string }>(
    "select full_name, email, need, created_at from waitlist_entries order by created_at desc",
  );
  return (
    <div className="wrap">
      <h1>Waitlist</h1>
      <ul>{rows.map((row) => <li key={row.email + row.created_at}>{row.full_name} · {row.email} · {row.need} · {formatDateTime(row.created_at)}</li>)}</ul>
    </div>
  );
}
