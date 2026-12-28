import { publicCheckoutClosed } from "@/config/launch";
import { createPaidOrder, getOrCreateDraft, saveDraft } from "@/lib/checkout";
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
  const draft = await getOrCreateDraft(session.customer.id);
  if (!draft.contact_verified || draft.directors.length === 0 || form.get("terms") !== "yes") {
    return Response.redirect(new URL("/start/review?error=Verify+your+contact+details+and+accept+the+terms.", request.url), 303);
  }
  const director = draft.directors[0];
  if (!director?.idDocumentId || !director.selfieDocumentId || !director.proofOfAddressDocumentId) {
    return Response.redirect(new URL("/start/directors?error=Upload+the+ID+copy,+selfie+and+proof+of+address+before+payment.", request.url), 303);
  }
  await saveDraft(draft.id, {
    add_compliance: form.get("add_compliance") === "yes",
    email_users: form.get("add_email") === "yes" ? 1 : 0,
    add_domain: form.get("add_email") === "yes",
    domain_name: cleanText(form.get("domain_name"), 120),
    accepted_terms: true,
    marketing_opt_in: form.get("marketing") === "yes",
  });
  const fresh = await getOrCreateDraft(session.customer.id);
  const orderId = await createPaidOrder(session.customer.id, fresh);
  return Response.redirect(new URL(`/start/pay/${orderId}`, request.url), 303);
}
