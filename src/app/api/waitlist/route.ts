import { randomUUID } from "node:crypto";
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
  const fullName = cleanText(form.get("full_name"), 120);
  const email = cleanText(form.get("email"), 200).toLowerCase();
  const need = cleanText(form.get("need"), 500);
  if (fullName.length < 2 || !isEmail(email) || need.length < 3) {
    return Response.redirect(new URL("/waitlist?error=1", request.url), 303);
  }
  await sql(
    `insert into waitlist_entries (id, full_name, email, need, launch_mode)
     values ($1, $2, $3, $4, $5)`,
    [randomUUID(), fullName, email, need, launchMode()],
  );
  return Response.redirect(new URL("/waitlist?saved=1", request.url), 303);
}
