import { randomUUID } from "node:crypto";
import { brand } from "@/config/brand";
import { launchMode } from "@/config/launch";
import { csrfFailure } from "@/lib/csrf";
import { sql } from "@/lib/db";
import { cleanText, isEmail } from "@/lib/validation";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const form = await request.formData();
  if (String(form.get("company_website") ?? "") !== "") {
    return Response.redirect(new URL("/waitlist?saved=1", request.url), 303);
  }
  const email = cleanText(form.get("email"), 200).toLowerCase();
  const need = cleanText(form.get("need"), 500);
  const marketing = form.get("marketing") === "yes";
  if (!isEmail(email)) {
    return Response.redirect(new URL("/waitlist?error=1", request.url), 303);
  }
  await sql(
    `insert into waitlist_entries (id, full_name, email, need, launch_mode, marketing_opt_in)
     values ($1, $2, $3, $4, $5, $6)`,
    [randomUUID(), null, email, need || null, launchMode(), marketing],
  );
  if (marketing) {
    await sql(
      `insert into marketing_consents (id, email, consent_text, consented, source)
       values ($1, $2, $3, true, $4)`,
      [randomUUID(), email, `Yes, send me marketing emails from ${brand.name}. I can unsubscribe at any time.`, "waitlist"],
    );
  }
  return Response.redirect(new URL("/waitlist?saved=1", request.url), 303);
}
