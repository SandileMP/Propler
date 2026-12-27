import { randomUUID } from "node:crypto";
import { recordConsentEvent } from "@/lib/consent";
import { csrfFailure } from "@/lib/csrf";
import { sql } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { cleanMultiline, cleanText, isEmail, isSaMobile } from "@/lib/validation";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(`contact:${ip}`, 10)) return Response.json({ ok: false, error: "Try again later." }, { status: 429 });
  const body = (await request.json().catch(() => null)) as {
    name?: string;
    email?: string;
    phone?: string;
    message?: string;
    consent?: boolean;
    website?: string;
  } | null;
  if (String(body?.website ?? "") !== "") return Response.json({ ok: true });
  const name = cleanText(body?.name ?? "", 120);
  const email = cleanText(body?.email ?? "", 200).toLowerCase();
  const phone = cleanText(body?.phone ?? "", 30);
  const message = cleanMultiline(body?.message ?? "", 4000);
  if (!name || !isEmail(email) || message.length < 5 || body?.consent !== true || (phone !== "" && !isSaMobile(phone))) {
    return Response.json({ ok: false, error: "Check the name, email, message and consent." }, { status: 400 });
  }
  await sql(
    `insert into contact_messages (id, full_name, email, phone, message) values ($1,$2,$3,$4,$5)`,
    [randomUUID(), name, email, phone, message],
  );
  await recordConsentEvent({ subjectKey: email, purpose: "contact_reply", granted: true, source: "contact" });
  return Response.json({ ok: true });
}
