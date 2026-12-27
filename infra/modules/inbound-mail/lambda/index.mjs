import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { SendRawEmailCommand, SESClient } from "@aws-sdk/client-ses";

const s3 = new S3Client({});
const ses = new SESClient({});

function headerValue(raw, name) {
  const match = raw.match(new RegExp(`^${name}:\\s*(.*)$`, "im"));
  return match ? match[1].trim() : "";
}

function failed(verdict) {
  return verdict?.status === "FAIL";
}

export async function handler(event) {
  const record = event?.Records?.[0]?.ses;
  const messageId = record?.mail?.messageId;
  if (!messageId) {
    console.log(JSON.stringify({ event: "inbound_mail_missing_id" }));
    return;
  }

  const bucket = process.env.MAIL_BUCKET;
  const prefix = process.env.MAIL_PREFIX || "inbound/";
  const object = await s3.send(new GetObjectCommand({
    Bucket: bucket,
    Key: `${prefix}${messageId}`,
  }));
  const raw = await object.Body.transformToString();

  if (failed(record.receipt?.spamVerdict) || failed(record.receipt?.virusVerdict)) {
    console.log(JSON.stringify({ event: "inbound_mail_held", messageId }));
    return;
  }

  const subject = headerValue(raw, "Subject") || "(no subject)";
  const forwarded = [
    `From: ${process.env.FORWARD_FROM}`,
    `To: ${process.env.FORWARD_TO}`,
    `Subject: Fwd: ${subject.replace(/[\r\n]+/g, " ")}`,
    "MIME-Version: 1.0",
    "Content-Type: message/rfc822",
    "",
    raw,
  ].join("\r\n");

  await ses.send(new SendRawEmailCommand({
    Source: process.env.FORWARD_FROM,
    Destinations: [process.env.FORWARD_TO],
    RawMessage: { Data: Buffer.from(forwarded) },
  }));

  console.log(JSON.stringify({ event: "inbound_mail_forwarded", messageId }));
}
