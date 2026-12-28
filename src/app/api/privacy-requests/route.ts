import { randomUUID } from "node:crypto";
import { recordConsentEvent } from "@/lib/consent";
import { csrfFailure } from "@/lib/csrf";
import { putPrivacyRequest } from "@/lib/data";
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
  await putPrivacyRequest({
    id: randomUUID(),
    customer_id: session.customer.id,
    kind,
    status: "received",
    detail: cleanMultiline(form.get("detail"), 2000),
    due_at: privacyDueAt(),
  });
  await recordConsentEvent({
    customerId: session.customer.id,
    subjectKey: session.customer.id,
    purpose: kind,
    granted: kind !== "objection",
    source: "privacy-request",
  });
  return Response.redirect(new URL("/app/privacy-requests", request.url), 303);
}
