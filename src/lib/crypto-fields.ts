import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { sql, sqlOne } from "./db";

let cachedKey: Buffer | null = null;

async function keyBytes(): Promise<Buffer> {
  if (cachedKey) return cachedKey;
  const configured = process.env.FIELD_ENCRYPTION_KEY?.trim();
  if (configured) {
    cachedKey = createHash("sha256").update(configured).digest();
    return cachedKey;
  }
  const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
  if (!published) {
    cachedKey = createHash("sha256").update("local-dev-only-not-for-production").digest();
    return cachedKey;
  }
  const existing = await sqlOne<{ value: string }>("select value from app_runtime_keys where name = $1", ["field_encryption"]);
  if (existing) {
    cachedKey = createHash("sha256").update(existing.value).digest();
    return cachedKey;
  }
  const generated = randomBytes(32).toString("hex");
  await sql(
    `insert into app_runtime_keys (name, value) values ($1, $2)
     on conflict (name) do nothing`,
    ["field_encryption", generated],
  );
  const stored = await sqlOne<{ value: string }>("select value from app_runtime_keys where name = $1", ["field_encryption"]);
  cachedKey = createHash("sha256").update(stored?.value ?? generated).digest();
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
