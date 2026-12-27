import { randomUUID } from "node:crypto";
import { site } from "@/config/site";
import { csrfFailure } from "@/lib/csrf";
import { sql } from "@/lib/db";
import { getDocumentStorage } from "@/lib/documents";
import { documentObjectKey } from "@/lib/documents/keys";
import { requireCustomer } from "@/lib/require-customer";
import { cleanText } from "@/lib/validation";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const session = await requireCustomer();
  if (!session) return Response.json({ error: "Sign in required" }, { status: 401 });
  const storage = getDocumentStorage();
  if (storage.name !== "s3") {
    return Response.json({ error: "Presigned uploads are available when document storage is S3." }, { status: 409 });
  }
  const body = (await request.json().catch(() => null)) as {
    filename?: string;
    mime?: string;
    byteSize?: number;
    kind?: string;
  } | null;
  const filename = cleanText(body?.filename ?? "", 180);
  const mime = cleanText(body?.mime ?? "", 80);
  const byteSize = Number(body?.byteSize ?? 0);
  const kind = cleanText(body?.kind ?? "", 40) || "identity";
  if (!filename || !site.allowedUploadTypes.includes(mime as (typeof site.allowedUploadTypes)[number]) || byteSize <= 0 || byteSize > site.maxUploadBytes) {
    return Response.json({ error: "Upload a PDF, JPEG or PNG under 2 MB." }, { status: 400 });
  }
  const id = randomUUID();
  const key = documentObjectKey(session.customer.id, id, filename);
  const upload = await storage.createUploadUrl({
    key,
    contentType: mime,
    contentLength: byteSize,
    expiresSeconds: 300,
  });
  await sql(
    `insert into documents (id, customer_id, kind, filename, mime, byte_size, content, uploaded_by, storage_provider, storage_key, upload_status)
     values ($1,$2,$3,$4,$5,$6,null,$7,'s3',$8,'pending')`,
    [id, session.customer.id, kind, filename, mime, byteSize, session.viewer.sub, key],
  );
  return Response.json({ documentId: id, upload });
}
