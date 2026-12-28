import { csrfFailure } from "@/lib/csrf";
import { getDocument, putDocument } from "@/lib/data";
import { getDocumentStorage } from "@/lib/documents";
import { scanDocument } from "@/lib/documents/scan";
import { requireCustomer } from "@/lib/require-customer";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const session = await requireCustomer();
  if (!session) return Response.json({ error: "Sign in required" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { documentId?: string } | null;
  const documentId = body?.documentId?.trim() ?? "";
  const doc = documentId ? await getDocument(documentId) : null;
  if (!doc || doc.customer_id !== session.customer.id || doc.storage_provider !== "s3" || !doc.storage_key) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  if (doc.upload_status === "ready") return Response.json({ documentId: doc.id, status: "ready" });
  const head = await getDocumentStorage().head(String(doc.storage_key));
  if (!head || head.contentLength !== Number(doc.byte_size) || head.contentType !== doc.mime) {
    return Response.json({ error: "Uploaded object does not match the declared file." }, { status: 409 });
  }
  const scan = await scanDocument({ filename: String(doc.filename ?? "") });
  await putDocument({
    ...doc,
    id: String(doc.id),
    upload_status: "ready",
    scan_status: scan.status,
    scan_detail: scan.detail,
    content: null,
  });
  return Response.json({ documentId: doc.id, status: scan.status === "clean" ? "ready" : scan.status });
}
