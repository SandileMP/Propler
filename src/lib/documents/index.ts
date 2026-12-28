import { DatabaseDocumentStorage } from "./database";
import type { DocumentStorage } from "./provider";
import { S3DocumentStorage, s3DocumentsConfigured } from "./s3";

export function getDocumentStorage(): DocumentStorage {
  const selected = process.env.DOCUMENT_STORAGE?.trim();
  if (selected === "s3" || s3DocumentsConfigured()) return new S3DocumentStorage();
  if (process.env.NODE_ENV === "production") {
    throw new Error("DOCUMENT_STORAGE=s3 is required in production");
  }
  return new DatabaseDocumentStorage();
}

export { s3DocumentsConfigured } from "./s3";
export type { DocumentStorage } from "./provider";
