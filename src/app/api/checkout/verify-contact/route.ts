import { createHash } from "node:crypto";
import { publicCheckoutClosed } from "@/config/launch";
import { site } from "@/config/site";
import { getOrCreateDraft, saveDraft } from "@/lib/checkout";
import { csrfFailure } from "@/lib/csrf";
import { consumeContactCode } from "@/lib/data";
import { requireCustomer } from "@/lib/require-customer";
import { cleanText, isEmail, isSaMobile } from "@/lib/validation";

export async function POST(request: Request) {
  const closed = publicCheckoutClosed();
  if (closed) return closed;
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const session = await requireCustomer();
  if (!session) return new Response("Sign in required", { status: 401 });
  const form = await request.formData();
  const email = cleanText(form.get("contact_email"), 200);
  const mobile = cleanText(form.get("contact_mobile"), 20);
  const otp = cleanText(form.get("otp"), 12);
  const live = process.env.CHECKOUT_ENABLED?.trim().toLowerCase() === "true" || process.env.NODE_ENV === "production";
  const accepted = live
    ? await consumeContactCode(session.customer.id, createHash("sha256").update(otp).digest("hex"))
    : otp === site.sampleOtp;
  if (!isEmail(email) || !isSaMobile(mobile) || !accepted) {
    return Response.redirect(new URL("/start/review?error=Enter+a+valid+email,+South+African+mobile+and+the+code+sent+to+you.", request.url), 303);
  }
  const draft = await getOrCreateDraft(session.customer.id);
  await saveDraft(draft.id, {
    contact_email: email,
    contact_mobile: mobile,
    contact_verified: true,
  });
  return Response.redirect(new URL("/start/review?verified=1", request.url), 303);
}
