import { attributionFromForm, attributionFromRequest } from "@/lib/attribution";
import { csrfFailure } from "@/lib/csrf";
import { getEmailProvider } from "@/lib/email";
import { createMagicLink } from "@/lib/session";
import { siteOrigin } from "@/config/origin";
import { cleanText, isEmail } from "@/lib/validation";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const form = await request.formData();
  const email = cleanText(form.get("email"), 200).toLowerCase();
  if (!isEmail(email)) {
    return Response.redirect(new URL("/login?error=Enter+a+valid+email+address.", request.url), 303);
  }
  const token = await createMagicLink(email, attributionFromRequest(request, attributionFromForm(form)));
  const link = `${siteOrigin()}/api/auth/callback?token=${encodeURIComponent(token)}`;
  await getEmailProvider().send({
    to: email,
    subject: "Your Propler sign-in link",
    text: `Use this link to sign in to Propler. It expires in 20 minutes.\n\n${link}\n`,
  });
  return Response.redirect(new URL("/login?sent=1", request.url), 303);
}
