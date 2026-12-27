import { randomUUID } from "node:crypto";
import { brand } from "@/config/brand";
import { launchMode } from "@/config/launch";
import { recordConsentEvent } from "@/lib/consent";
import { csrfFailure } from "@/lib/csrf";
import { sql } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { cleanText, isEmail, isSaMobile } from "@/lib/validation";

type WaitlistBody = {
  name?: string;
  email?: string;
  phone?: string;
  interests?: string[];
  consent?: boolean;
  marketing?: boolean;
  website?: string;
  source?: string;
};

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(`waitlist:${ip}`)) return Response.json({ ok: false, error: "Try again later." }, { status: 429 });

  const contentType = request.headers.get("content-type") ?? "";
  const json = contentType.includes("application/json") ? ((await request.json().catch(() => null)) as WaitlistBody | null) : null;
  const form = json ? null : await request.formData();
  const website = json ? String(json.website ?? "") : String(form?.get("website") ?? form?.get("company_website") ?? "");
  if (website !== "") {
    return json ? Response.json({ ok: true }) : Response.redirect(new URL("/waitlist?saved=1", request.url), 303);
  }

  const name = cleanText(json ? json.name ?? "" : form?.get("name") ?? "", 120);
  const email = cleanText(json ? json.email ?? "" : form?.get("email") ?? "", 200).toLowerCase();
  const phone = cleanText(json ? json.phone ?? "" : form?.get("phone") ?? "", 30);
  const interests = json
    ? (json.interests ?? []).map((value) => cleanText(value, 40)).filter(Boolean).join(", ")
    : cleanText(form?.get("need") ?? "", 500);
  const consent = json ? json.consent === true : form?.get("consent") === "yes";
  const marketing = json ? json.marketing === true : form?.get("marketing") === "yes";
  const source = cleanText(json ? json.source ?? "waitlist" : "waitlist-form", 80);

  if (!isEmail(email) || !consent || (phone !== "" && !isSaMobile(phone))) {
    return json
      ? Response.json({ ok: false, error: "Enter a valid email address and confirm consent." }, { status: 400 })
      : Response.redirect(new URL("/waitlist?error=1", request.url), 303);
  }

  await sql(
    `insert into waitlist_entries (id, full_name, email, need, launch_mode, marketing_opt_in, phone, interests, source)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [randomUUID(), name || null, email, interests || null, launchMode(), marketing, phone, interests, source],
  );
  await recordConsentEvent({ subjectKey: email, purpose: "waitlist", granted: true, source });
  if (marketing) {
    await sql(
      `insert into marketing_consents (id, email, consent_text, consented, source)
       values ($1, $2, $3, true, $4)`,
      [randomUUID(), email, `Yes, send me marketing emails from ${brand.name}. I can unsubscribe at any time.`, source],
    );
    await recordConsentEvent({ subjectKey: email, purpose: "marketing", granted: true, source });
  } else {
    await recordConsentEvent({ subjectKey: email, purpose: "marketing", granted: false, source });
  }
  return json ? Response.json({ ok: true }) : Response.redirect(new URL("/waitlist?saved=1", request.url), 303);
}
