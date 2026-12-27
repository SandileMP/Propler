import { SignInGate } from "@/components/SignInGate";
import { sql } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { requireCustomer } from "@/lib/require-customer";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const docs = await sql<{ id: string; filename: string; kind: string; created_at: string }>(
    "select id, filename, kind, created_at from documents where customer_id = $1 and upload_status = 'ready' order by created_at desc",
    [session.customer.id],
  );
  return (
    <div className="wrap">
      <H1>Documents</H1>
      <p>Downloads are available only to the account that owns the file.</p>
      <ul>
        {docs.map((doc) => (
          <li key={doc.id}><a href={`/api/documents/${doc.id}`}>{doc.filename}</a> · {doc.kind} · {formatDateTime(doc.created_at)}</li>
        ))}
      </ul>
    </div>
  );
}
