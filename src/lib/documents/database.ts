import type { DocumentHead, DocumentPut, DocumentStorage, PresignedUpload } from "./provider";

/** Local and preview storage. Bytes stay on the document item; object methods are unused. */
export class DatabaseDocumentStorage implements DocumentStorage {
  readonly name = "database" as const;

  async put(_input: DocumentPut): Promise<void> {
    return;
  }

  async get(_key: string): Promise<Buffer> {
    throw new Error("Local document storage reads bytes from the document item, not from an object key.");
  }

  async head(_key: string): Promise<DocumentHead | null> {
    return null;
  }

  async createUploadUrl(): Promise<PresignedUpload> {
    throw new Error("Presigned uploads require S3 document storage.");
  }
}
