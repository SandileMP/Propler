import { Forbidden, SignInGate } from "@/components/SignInGate";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { listOfflineConversions } from "@/lib/data";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

function text(value: unknown): string {
  return value == null ? "" : String(value);
}

export default async function ConversionsAdminPage() {
  if (!(await getViewer()).verified) return <SignInGate />;
  if (!(await requireStaff())) return <Forbidden />;
  const rows = await listOfflineConversions();
  return (
    <div className="wrap">
      <H1>Offline conversions</H1>
      <p>Pending rows are ready for a later Google Ads offline import. This page does not upload them.</p>
      <p><a href="/api/admin/conversions">Download pending CSV</a></p>
      <ul>
        {rows.map((row) => (
          <li key={text(row.id)}>
            {text(row.status)} · {text(row.transaction_id || row.id)} · {text(row.conversion_value)} {text(row.currency)} · {text(row.gclid || row.gbraid || row.wbraid) || "no click id"} · consent {text(row.consent_state) || "denied"}
          </li>
        ))}
      </ul>
    </div>
  );
}
