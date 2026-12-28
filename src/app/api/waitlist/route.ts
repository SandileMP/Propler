import { randomUUID } from "node:crypto";
import { brand } from "@/config/brand";
import { launchMode } from "@/config/launch";
import { attributionFields, attributionFromForm, attributionFromRecord, attributionFromRequest } from "@/lib/attribution";
import { recordConsentEvent } from "@/lib/consent";
import { csrfFailure } from "@/lib/csrf";
import { putMarketingConsent, putWaitlist } from "@/lib/data";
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
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  ref?: string;
  referrer?: string;
  landing_path?: string;
  captured_at?: string;
  heard_about?: string;
  heard_about_other?: string;
  gclid?: string;
  gbraid?: string;
  wbraid?: string;
  click_at?: string;
  consent_state?: string;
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
  const attribution = attributionFromRequest(
    request,
    json ? attributionFromRecord(json as Record<string, unknown>) : attributionFromForm(form ?? new FormData()),
  );

  if (!isEmail(email) || !consent || (phone !== "" && !isSaMobile(phone))) {
    return json
      ? Response.json({ ok: false, error: "Enter a valid email address and confirm consent." }, { status: 400 })
      : Response.redirect(new URL("/waitlist?error=1", request.url), 303);
  }

  const id = randomUUID();
  await putWaitlist({
    id,
    full_name: name || null,
    email,
    need: interests || null,
    launch_mode: launchMode(),
    marketing_opt_in: marketing,
    phone,
    interests,
    source,
    ...attributionFields(attribution),
  });
  await recordConsentEvent({ subjectKey: email, purpose: "waitlist", granted: true, source });
  if (marketing) {
    await putMarketingConsent({
      id: randomUUID(),
      email,
      consent_text: `Yes, send me marketing emails from ${brand.name}. I can unsubscribe at any time.`,
      consented: true,
      source,
    });
    await recordConsentEvent({ subjectKey: email, purpose: "marketing", granted: true, source });
  } else {
    await recordConsentEvent({ subjectKey: email, purpose: "marketing", granted: false, source });
  }
  return json ? Response.json({ ok: true, id }) : Response.redirect(new URL("/waitlist?saved=1", request.url), 303);
}
