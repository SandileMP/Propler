import {
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { DocumentHead, DocumentPut, DocumentStorage, PresignedUpload } from "./provider";

function required(name: string): string {
  const value = process.env[name]?.trim() ?? "";
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

export class S3DocumentStorage implements DocumentStorage {
  readonly name = "s3" as const;
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly kmsKeyId: string;

  constructor() {
    this.bucket = required("DOCUMENTS_BUCKET");
    this.kmsKeyId = required("DOCUMENTS_KMS_KEY_ID");
    this.client = new S3Client({ region: process.env.AWS_REGION?.trim() || "af-south-1" });
  }

  async put(input: DocumentPut): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: input.key,
        Body: input.body,
        ContentType: input.contentType,
        ServerSideEncryption: "aws:kms",
        SSEKMSKeyId: this.kmsKeyId,
        BucketKeyEnabled: true,
      }),
    );
  }

  async get(key: string): Promise<Buffer> {
    const result = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
    if (!result.Body) throw new Error("Document object is empty");
    return Buffer.from(await result.Body.transformToByteArray());
  }

  async head(key: string): Promise<DocumentHead | null> {
    try {
      const result = await this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: key }));
      return {
        contentType: result.ContentType ?? "application/octet-stream",
        contentLength: result.ContentLength ?? 0,
      };
    } catch (error) {
      const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
      if (status === 404) return null;
      throw error;
    }
  }

  async createUploadUrl(input: {
    key: string;
    contentType: string;
    contentLength: number;
    expiresSeconds: number;
  }): Promise<PresignedUpload> {
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: input.key,
      ContentType: input.contentType,
      ContentLength: input.contentLength,
      ServerSideEncryption: "aws:kms",
      SSEKMSKeyId: this.kmsKeyId,
      BucketKeyEnabled: true,
    });
    const url = await getSignedUrl(this.client, command, { expiresIn: input.expiresSeconds });
    return {
      url,
      expiresSeconds: input.expiresSeconds,
      headers: {
        "content-type": input.contentType,
        "content-length": String(input.contentLength),
        "x-amz-server-side-encryption": "aws:kms",
        "x-amz-server-side-encryption-aws-kms-key-id": this.kmsKeyId,
        "x-amz-server-side-encryption-bucket-key-enabled": "true",
      },
    };
  }
}

export function s3DocumentsConfigured(): boolean {
  return (process.env.DOCUMENTS_BUCKET?.trim() ?? "") !== "" && (process.env.DOCUMENTS_KMS_KEY_ID?.trim() ?? "") !== "";
}
