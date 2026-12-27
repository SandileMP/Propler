import { publicCheckoutClosed } from "@/config/launch";
import { getOrCreateDraft, namesFromForm, saveDraft } from "@/lib/checkout";
import { csrfFailure } from "@/lib/csrf";
import { requireCustomer } from "@/lib/require-customer";
import { cleanText } from "@/lib/validation";

export async function POST(request: Request) {
  const closed = publicCheckoutClosed();
  if (closed) return closed;
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const session = await requireCustomer();
  if (!session) return new Response("Sign in required", { status: 401 });
  const form = await request.formData();
  const withName = form.get("with_name") !== "no";
  const names = namesFromForm(form);
  const activity = cleanText(form.get("business_activity"), 300);
  if ((withName && names.length === 0) || activity.length < 3) {
    return Response.redirect(new URL("/start?error=Add+at+least+one+name+and+the+business+activity.", request.url), 303);
  }
  const draft = await getOrCreateDraft(session.customer.id);
  await saveDraft(draft.id, {
    with_name: withName,
    names,
    business_activity: activity,
    step: "directors",
  });
  return Response.redirect(new URL("/start/directors", request.url), 303);
}
