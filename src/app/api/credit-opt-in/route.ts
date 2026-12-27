import { randomUUID } from "node:crypto";
import { homepage } from "@/content/homepage";
import { csrfFailure } from "@/lib/csrf";
import { sql } from "@/lib/db";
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
  await sql(
    `insert into marketing_consents (id, email, consent_text, consented, source)
     values ($1, $2, $3, true, $4)`,
    [randomUUID(), email, homepage.grow.consent, "credit-guide"],
  );
  return Response.redirect(new URL(`${guide}?optin=saved`, request.url), 303);
}
