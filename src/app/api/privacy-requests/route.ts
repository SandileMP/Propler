import { randomUUID } from "node:crypto";
import { csrfFailure } from "@/lib/csrf";
import { sql } from "@/lib/db";
import { privacyDueAt, privacyKinds } from "@/lib/privacy";
import { requireCustomer } from "@/lib/require-customer";
import { cleanMultiline } from "@/lib/validation";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const session = await requireCustomer();
  if (!session) return new Response("Sign in required", { status: 401 });
  const form = await request.formData();
  const kind = String(form.get("kind") ?? "");
  if (!privacyKinds.includes(kind as (typeof privacyKinds)[number])) return new Response("Choose access, correction, deletion or objection", { status: 400 });
  await sql(
    `insert into privacy_requests (id, customer_id, kind, status, detail, due_at) values ($1,$2,$3,'received',$4,$5)`,
    [randomUUID(), session.customer.id, kind, cleanMultiline(form.get("detail"), 2000), privacyDueAt()],
  );
  await sql(
    `insert into consent_events (id, customer_id, subject_key, purpose, granted, version, source) values ($1,$2,$3,$4,$5,'2026-12','privacy-request')`,
    [randomUUID(), session.customer.id, session.customer.id, kind, kind !== "objection"],
  );
  return Response.redirect(new URL("/app/privacy-requests", request.url), 303);
}
