import { randomUUID } from "node:crypto";
import { homepage } from "@/content/homepage";
import { attributionFields, attributionFromForm, attributionFromRequest } from "@/lib/attribution";
import { csrfFailure } from "@/lib/csrf";
import { putMarketingConsent } from "@/lib/data";
import { isEmail } from "@/lib/validation";

const guide = "/credit-score/good-credit-score";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const consent = form.get("consent") === "yes";
  if (!isEmail(email) || !consent) {
    return Response.redirect(new URL(`${guide}?optin=invalid`, request.url), 303);
  }
  const id = randomUUID();
  await putMarketingConsent({
    id,
    email,
    consent_text: homepage.grow.consent,
    consented: true,
    source: "credit-guide",
    ...attributionFields(attributionFromRequest(request, attributionFromForm(form))),
  });
  if ((request.headers.get("accept") ?? "").includes("application/json")) {
    return Response.json({ ok: true, id });
  }
  return Response.redirect(new URL(`${guide}?optin=saved`, request.url), 303);
}
