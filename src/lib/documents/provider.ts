export type DocumentPut = {
  key: string;
  body: Buffer;
  contentType: string;
};

export type DocumentHead = {
  contentType: string;
  contentLength: number;
};

export type PresignedUpload = {
  url: string;
  headers: Record<string, string>;
  expiresSeconds: number;
};

export interface DocumentStorage {
  readonly name: "database" | "s3";
  put(input: DocumentPut): Promise<void>;
  get(key: string): Promise<Buffer>;
  head(key: string): Promise<DocumentHead | null>;
  createUploadUrl(input: {
    key: string;
    contentType: string;
    contentLength: number;
    expiresSeconds: number;
  }): Promise<PresignedUpload>;
}
