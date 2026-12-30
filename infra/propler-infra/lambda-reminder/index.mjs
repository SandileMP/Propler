import { SecretsManagerClient, GetSecretValueCommand } from "@aws-sdk/client-secrets-manager";

const sm = new SecretsManagerClient({ region: process.env.AWS_REGION || "af-south-1" });

export const handler = async () => {
  const secretArn = process.env.APP_SECRETS_ARN;
  const targetUrl = process.env.REMINDER_URL || "https://propler.co.za/api/internal/reminders";
  const resp = await sm.send(new GetSecretValueCommand({ SecretId: secretArn }));
  const parsed = JSON.parse(resp.SecretString || "{}");
  const secret = parsed.REMINDER_JOB_SECRET;
  if (!secret) throw new Error("REMINDER_JOB_SECRET missing from app secret");

  const res = await fetch(targetUrl, {
    method: "POST",
    headers: { "x-reminder-secret": secret, "content-type": "application/json" },
    body: "{}",
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Reminder endpoint returned ${res.status}: ${text.slice(0, 500)}`);
  }
  return { statusCode: res.status, body: text.slice(0, 500) };
};
