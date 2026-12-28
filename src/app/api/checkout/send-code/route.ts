import { randomInt } from "node:crypto";
import { createHash } from "node:crypto";
import { publicCheckoutClosed } from "@/config/launch";
import { getOrCreateDraft } from "@/lib/checkout";
import { csrfFailure } from "@/lib/csrf";
import { putContactCode } from "@/lib/data";
import { getEmailProvider } from "@/lib/email";
import { requireCustomer } from "@/lib/require-customer";
import { ttlAfter } from "@/lib/store";
import { cleanText, isEmail } from "@/lib/validation";

export async function POST(request: Request) {
  const closed = publicCheckoutClosed();
  if (closed) return closed;
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const session = await requireCustomer();
  if (!session) return new Response("Sign in required", { status: 401 });
  const form = await request.formData();
  const email = cleanText(form.get("contact_email"), 200);
  if (!isEmail(email)) {
    return Response.redirect(new URL("/start/review?error=Enter+a+valid+email+address.", request.url), 303);
  }
  const code = String(randomInt(100000, 999999));
  await putContactCode(session.customer.id, createHash("sha256").update(code).digest("hex"), email, ttlAfter(15 * 60));
  await getOrCreateDraft(session.customer.id);
  await getEmailProvider().send({
    to: email,
    subject: "Your Propler contact code",
    text: `Your Propler contact code is ${code}. It expires in 15 minutes.\n`,
  });
  return Response.redirect(new URL("/start/review?sent=1", request.url), 303);
}
