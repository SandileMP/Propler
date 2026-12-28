import { Forbidden, SignInGate } from "@/components/SignInGate";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { listCustomers } from "@/lib/data";
import { AttributionSummary } from "@/components/AttributionSummary";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

function text(value: unknown): string {
  return value == null ? "" : String(value);
}

export default async function AdminCustomersPage() {
  if (!(await getViewer()).verified) return <SignInGate />;
  if (!(await requireStaff())) return <Forbidden />;
  const rows = await listCustomers(100);
  return (
    <div className="wrap">
      <H1>Customers</H1>
      <ul>{rows.map((row) => <li key={text(row.id) || text(row.email) + text(row.display_name)}>{text(row.display_name)} · {text(row.email)}<AttributionSummary row={row} /></li>)}</ul>
    </div>
  );
}
