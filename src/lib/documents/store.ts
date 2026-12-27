import { randomUUID } from "node:crypto";
import { sql, sqlOne } from "@/lib/db";
import { getDocumentStorage } from "./index";
import { documentObjectKey } from "./keys";
import { scanDocument } from "./scan";
import { uploadAllowed } from "./upload";

export { uploadAllowed };

export type DocumentRecord = {
  id: string;
  customer_id: string;
  filename: string;
  mime: string;
  byte_size: number;
  content: Buffer | null;
  storage_provider: string;
  storage_key: string | null;
  upload_status: string;
  scan_status: string;
};

export async function saveUploadedDocument(input: {
  customerId: string;
  kind: string;
  filename: string;
  mime: string;
  bytes: Buffer;
  uploadedBy: string;
  orderId?: string | null;
  companyId?: string | null;
}): Promise<string> {
  const id = randomUUID();
  const storage = getDocumentStorage();
  const filename = input.filename.slice(0, 180);
  const scan = await scanDocument({ filename, bytes: input.bytes });
  if (storage.name === "s3") {
    const key = documentObjectKey(input.customerId, id, filename);
    await storage.put({ key, body: input.bytes, contentType: input.mime });
    await sql(
      `insert into documents (id, customer_id, kind, filename, mime, byte_size, content, uploaded_by, storage_provider, storage_key, upload_status, scan_status, scan_detail)
       values ($1,$2,$3,$4,$5,$6,null,$7,'s3',$8,'ready',$9,$10)`,
      [id, input.customerId, input.kind, filename, input.mime, input.bytes.length, input.uploadedBy, key, scan.status, scan.detail],
    );
    await sql("update documents set order_id = $2, company_id = $3 where id = $1", [id, input.orderId ?? null, input.companyId ?? null]);
    return id;
  }
  await sql(
    `insert into documents (id, customer_id, order_id, company_id, kind, filename, mime, byte_size, content, uploaded_by, storage_provider, upload_status, scan_status, scan_detail)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'database','ready',$11,$12)`,
    [id, input.customerId, input.orderId ?? null, input.companyId ?? null, input.kind, filename, input.mime, input.bytes.length, input.bytes, input.uploadedBy, scan.status, scan.detail],
  );
  return id;
}

export async function readDocumentBytes(doc: DocumentRecord): Promise<Buffer> {
  if (doc.upload_status !== "ready" || doc.scan_status !== "clean") throw new Error("Document upload is not complete");
  if (doc.storage_provider === "s3") {
    if (!doc.storage_key) throw new Error("Document object key is missing");
    return getDocumentStorage().get(doc.storage_key);
  }
  if (!doc.content) throw new Error("Document content is missing");
  return doc.content;
}

export async function loadDocument(id: string): Promise<DocumentRecord | null> {
  return sqlOne<DocumentRecord>(
    `select id, customer_id, filename, mime, byte_size, content, storage_provider, storage_key, upload_status, scan_status
     from documents where id = $1`,
    [id],
  );
}
