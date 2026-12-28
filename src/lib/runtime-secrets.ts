import { GetSecretValueCommand, SecretsManagerClient } from "@aws-sdk/client-secrets-manager";

const keys = [
  "PAYSTACK_SECRET_KEY",
  "PAYSTACK_PUBLIC_KEY",
  "FIELD_ENCRYPTION_KEY",
  "ADMIN_EMAILS",
  "SES_FROM_ADDRESS",
  "DOCUMENTS_BUCKET",
  "DOCUMENTS_KMS_KEY_ID",
  "REMINDER_JOB_SECRET",
  "SCAN_JOB_SECRET",
  "GOOGLE_ADS_TAG_ID",
  "GOOGLE_ADS_LABEL_PAYMENT",
  "GOOGLE_ADS_LABEL_REG_START",
  "GOOGLE_ADS_LABEL_SIGNUP",
] as const;

let loaded: Promise<void> | null = null;

/** Load production secrets from AWS Secrets Manager. Values already in the environment win. */
export function loadRuntimeSecrets(): Promise<void> {
  loaded ??= readSecret();
  return loaded;
}

async function readSecret(): Promise<void> {
  const arn = process.env.APP_SECRETS_ARN?.trim() ?? "";
  if (!arn) return;
  const client = new SecretsManagerClient({ region: process.env.AWS_REGION?.trim() || "af-south-1" });
  const result = await client.send(new GetSecretValueCommand({ SecretId: arn }));
  const raw = result.SecretString ?? "";
  if (!raw) throw new Error("APP_SECRETS_ARN did not return a secret string.");
  const parsed = JSON.parse(raw) as Record<string, unknown>;
  for (const key of keys) {
    if (process.env[key]?.trim()) continue;
    const value = parsed[key];
    if (typeof value === "string" && value.trim()) process.env[key] = value.trim();
  }
}
