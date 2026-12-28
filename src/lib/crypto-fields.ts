import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { getRuntimeKey, putRuntimeKey } from "./data";

let cachedKey: Buffer | null = null;

async function keyBytes(): Promise<Buffer> {
  if (cachedKey) return cachedKey;
  const configured = process.env.FIELD_ENCRYPTION_KEY?.trim();
  if (configured) {
    cachedKey = createHash("sha256").update(configured).digest();
    return cachedKey;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("FIELD_ENCRYPTION_KEY is not set");
  }
  const existing = await getRuntimeKey("field_encryption");
  if (existing) {
    cachedKey = createHash("sha256").update(existing).digest();
    return cachedKey;
  }
  const generated = randomBytes(32).toString("hex");
  await putRuntimeKey("field_encryption", generated);
  const stored = (await getRuntimeKey("field_encryption")) ?? generated;
  cachedKey = createHash("sha256").update(stored).digest();
  return cachedKey;
}

export async function encryptField(plain: string): Promise<string> {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", await keyBytes(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export async function decryptField(payload: string): Promise<string> {
  const [iv, tag, data] = payload.split(".");
  const decipher = createDecipheriv("aes-256-gcm", await keyBytes(), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
}

export function contentHash(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
