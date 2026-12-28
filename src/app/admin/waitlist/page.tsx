import { Forbidden, SignInGate } from "@/components/SignInGate";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { listWaitlist } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { AttributionSummary } from "@/components/AttributionSummary";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

function text(value: unknown): string {
  return value == null ? "" : String(value);
}

export default async function WaitlistAdminPage() {
  if (!(await getViewer()).verified) return <SignInGate />;
  if (!(await requireStaff())) return <Forbidden />;
  const rows = await listWaitlist();
  return (
    <div className="wrap">
      <H1>Waitlist</H1>
      <ul>{rows.map((row) => <li key={text(row.id) || text(row.email) + text(row.created_at)}>{text(row.email)} · {text(row.need) || "No service interest"} · marketing {row.marketing_opt_in ? "yes" : "no"} · {formatDateTime(text(row.created_at))}<AttributionSummary row={row} /></li>)}</ul>
    </div>
  );
}
