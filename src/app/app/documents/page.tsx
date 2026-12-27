import { SignInGate } from "@/components/SignInGate";
import { sql } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { requireCustomer } from "@/lib/require-customer";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const docs = await sql<{ id: string; filename: string; kind: string; created_at: string; scan_status: string }>(
    "select id, filename, kind, created_at, scan_status from documents where customer_id = $1 and upload_status = 'ready' order by created_at desc",
    [session.customer.id],
  );
  return (
    <div className="wrap">
      <H1>Documents</H1>
      <p>Downloads are available only to the account that owns the file, and only after the malware scan is clean.</p>
      <ul>
        {docs.map((doc) => (
          <li key={doc.id}>
            {doc.scan_status === "clean" ? <a href={`/api/documents/${doc.id}`}>{doc.filename}</a> : doc.filename}
            {" · "}{doc.kind} · scan {doc.scan_status} · {formatDateTime(doc.created_at)}
          </li>
        ))}
      </ul>
    </div>
  );
}
