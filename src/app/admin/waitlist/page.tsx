import { Forbidden, SignInGate } from "@/components/SignInGate";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { sql } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function WaitlistAdminPage() {
  if (!(await getViewer()).verified) return <SignInGate />;
  if (!(await requireStaff())) return <Forbidden />;
  const rows = await sql<{ full_name: string | null; email: string; need: string | null; marketing_opt_in: boolean; created_at: string }>(
    "select full_name, email, need, marketing_opt_in, created_at from waitlist_entries order by created_at desc",
  );
  return (
    <div className="wrap">
      <H1>Waitlist</H1>
      <ul>{rows.map((row) => <li key={row.email + row.created_at}>{row.email} · {row.need || "No service interest"} · marketing {row.marketing_opt_in ? "yes" : "no"} · {formatDateTime(row.created_at)}</li>)}</ul>
    </div>
  );
}
