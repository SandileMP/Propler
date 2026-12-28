import { SignInGate } from "@/components/SignInGate";
import { listDocumentsByCustomer } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { requireCustomer } from "@/lib/require-customer";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const docs = (await listDocumentsByCustomer(session.customer.id)).filter((doc) => String(doc.upload_status ?? "") === "ready");
  return (
    <div className="wrap">
      <H1>Documents</H1>
      <p>Downloads are available only to the account that owns the file, and only after the malware scan is clean.</p>
      <ul>
        {docs.map((doc) => (
          <li key={doc.id}>
            {String(doc.scan_status ?? "") === "clean" ? <a href={`/api/documents/${doc.id}`}>{String(doc.filename ?? "")}</a> : String(doc.filename ?? "")}
            {" · "}{String(doc.kind ?? "")} · scan {String(doc.scan_status ?? "")} · {formatDateTime(String(doc.created_at ?? ""))}
          </li>
        ))}
      </ul>
    </div>
  );
}
