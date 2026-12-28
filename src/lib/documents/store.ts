import { randomUUID } from "node:crypto";
import { getDocument, putDocument } from "@/lib/data";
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

function asRecord(row: Record<string, unknown>): DocumentRecord {
  const content = row.content;
  return {
    id: String(row.id),
    customer_id: String(row.customer_id),
    filename: String(row.filename ?? ""),
    mime: String(row.mime ?? ""),
    byte_size: Number(row.byte_size ?? 0),
    content: Buffer.isBuffer(content) ? content : content ? Buffer.from(content as Uint8Array) : null,
    storage_provider: String(row.storage_provider ?? ""),
    storage_key: row.storage_key ? String(row.storage_key) : null,
    upload_status: String(row.upload_status ?? ""),
    scan_status: String(row.scan_status ?? ""),
  };
}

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
    await putDocument({
      id,
      customer_id: input.customerId,
      order_id: input.orderId ?? null,
      company_id: input.companyId ?? null,
      kind: input.kind,
      filename,
      mime: input.mime,
      byte_size: input.bytes.length,
      content: null,
      uploaded_by: input.uploadedBy,
      storage_provider: "s3",
      storage_key: key,
      upload_status: "ready",
      scan_status: scan.status,
      scan_detail: scan.detail,
    });
    return id;
  }
  if (process.env.NODE_ENV === "production") throw new Error("Document storage must be S3 in production");
  await putDocument({
    id,
    customer_id: input.customerId,
    order_id: input.orderId ?? null,
    company_id: input.companyId ?? null,
    kind: input.kind,
    filename,
    mime: input.mime,
    byte_size: input.bytes.length,
    content: input.bytes,
    uploaded_by: input.uploadedBy,
    storage_provider: "memory",
    storage_key: null,
    upload_status: "ready",
    scan_status: scan.status,
    scan_detail: scan.detail,
  });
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
  const row = await getDocument(id);
  return row ? asRecord(row) : null;
}
