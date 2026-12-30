import { DynamoDBClient, PutItemCommand } from "@aws-sdk/client-dynamodb";
import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";
import { randomUUID } from "node:crypto";
const ddb = new DynamoDBClient({});
const sns = new SNSClient({});
const json = (statusCode, body) => ({ statusCode, headers: { "content-type": "application/json", "cache-control": "no-store" }, body: JSON.stringify(body) });
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;
const INTERESTS = new Set(["registration", "compliance", "domain-email"]);
const s = (v, n) => (v == null || v === "" ? undefined : String(v).trim().slice(0, n));
export const handler = async (event) => {
  const h = event.headers || {};
  if (h["x-origin-secret"] !== process.env.ORIGIN_SECRET) return json(403, { ok: false });
  const path = event.rawPath || "";
  let b;
  try { b = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body || "", "base64").toString() : (event.body || "{}")); } catch { return json(400, { ok: false, error: "invalid_json" }); }
  if (b.website || b.hp) return json(200, { ok: true }); // honeypot
  const email = String(b.email || "").trim().toLowerCase();
  if (!EMAIL.test(email)) return json(400, { ok: false, error: "invalid_email" });
  if (b.consent !== true) return json(400, { ok: false, error: "consent_required" });
  const now = new Date().toISOString();
  const base = { email: { S: email }, createdAt: { S: now }, consent: { BOOL: true } };
  for (const [k, n] of [["name", 120], ["phone", 32], ["source", 200]]) { const v = s(b[k], n); if (v) base[k] = { S: v }; }
  try {
    if (path.endsWith("/waitlist")) {
      const ints = Array.isArray(b.interests) ? [...new Set(b.interests.map(String))].filter((x) => INTERESTS.has(x)) : [];
      if (ints.length) base.interests = { SS: ints };
      base.consentText = { S: "POPIA waitlist consent v1" };
      try {
        await ddb.send(new PutItemCommand({ TableName: process.env.WAITLIST_TABLE, Item: base, ConditionExpression: "attribute_not_exists(email)" }));
      } catch (e) { if (e.name !== "ConditionalCheckFailedException") throw e; }
      return json(200, { ok: true });
    }
    if (path.endsWith("/contact")) {
      const message = s(b.message, 4000);
      if (!message) return json(400, { ok: false, error: "message_required" });
      const id = randomUUID();
      await ddb.send(new PutItemCommand({ TableName: process.env.CONTACT_TABLE, Item: { ...base, id: { S: id }, message: { S: message }, consentText: { S: "POPIA contact consent v1" } } }));
      await sns.send(new PublishCommand({ TopicArn: process.env.CONTACT_TOPIC, Subject: "Propler contact form", Message: `From: ${b.name || ""} <${email}> ${b.phone || ""}\nID: ${id}\n\n${message}` }));
      return json(200, { ok: true });
    }
    return json(404, { ok: false });
  } catch (e) { console.error("handler_failed", e.name); return json(500, { ok: false }); }
};
