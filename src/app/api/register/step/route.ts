import { randomUUID } from "node:crypto";
import {
  addDirector,
  checkoutApplication,
  checkoutBlocker,
  getApplication,
  recordConsent,
  recordMandate,
  updateApplication,
} from "@/lib/registration";
import { attributionFromForm, attributionFromRequest } from "@/lib/attribution";
import { csrfFailure } from "@/lib/csrf";
import { rememberCustomerAttribution } from "@/lib/signup-attribution";
import { deleteChildren, putChild } from "@/lib/data";
import { requireCustomer } from "@/lib/require-customer";
import { cleanText, isEmail, isSaMobile, isValidSaId } from "@/lib/validation";

const nextStep: Record<string, string> = {
  eligibility: "name",
  name: "directors",
  company: "consent",
  consent: "checkout",
};

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const session = await requireCustomer();
  if (!session) return new Response("Sign in required", { status: 401 });
  const form = await request.formData();
  const id = String(form.get("application_id") ?? "");
  const step = String(form.get("step") ?? "");
  const application = await getApplication(id, session.customer.id);
  if (!application) return new Response("Not found", { status: 404 });
  const back = (message: string) => Response.redirect(new URL(`/app/register/${id}/${step}?error=${encodeURIComponent(message)}`, request.url), 303);

  if (step === "eligibility") {
    if (form.get("sa_directors") !== "yes" || form.get("pty") !== "yes" || form.get("individuals") !== "yes" || form.get("privacy") !== "yes") {
      return Response.redirect(new URL("/app/register/unsupported", request.url), 303);
    }
    const email = cleanText(form.get("email"));
    const mobile = cleanText(form.get("mobile"));
    if (!isEmail(email) || !isSaMobile(mobile)) return back("Enter a valid email and South African mobile number.");
    await updateApplication(id, session.customer.id, {
      eligibility: {
        fullName: cleanText(form.get("full_name")),
        email,
        mobile,
        marketing: form.get("marketing") === "yes",
      },
      status: "draft",
    });
    await rememberCustomerAttribution(session.customer.id, attributionFromRequest(request, attributionFromForm(form)));
  }

  if (step === "name") {
    const withName = form.get("with_name") !== "no";
    const names = [1, 2, 3, 4].map((n) => cleanText(form.get(`name${n}`), 120)).filter(Boolean);
    if (withName && (names.length < 1 || names.length > 4)) return back("Enter between 1 and 4 names.");
    if (names.some((name) => /\(pty\)\s*ltd/i.test(name))) return back("Leave off the (Pty) Ltd suffix.");
    await updateApplication(id, session.customer.id, {
      with_name: withName,
      names,
      fallback: cleanText(form.get("fallback"), 200),
    });
  }

  if (step === "directors") {
    const idNumber = cleanText(form.get("id_number"), 13);
    if (!isValidSaId(idNumber)) return back("The South African ID number failed the format or checksum check.");
    const token = await addDirector({
      customerId: session.customer.id,
      applicationId: id,
      fullName: cleanText(form.get("full_name")),
      surname: cleanText(form.get("surname")),
      idNumber,
      email: cleanText(form.get("email")),
      mobile: cleanText(form.get("mobile")),
      residential: cleanText(form.get("residential"), 300),
      postal: cleanText(form.get("postal"), 300),
    });
    return Response.redirect(new URL(`/app/register/${id}/directors?invite=${token}`, request.url), 303);
  }

  if (step === "company") {
    const shares = Number(form.get("shares") ?? 0);
    const holder = cleanText(form.get("holder"), 160);
    const beneficialOwner = cleanText(form.get("bo"), 160);
    if (!Number.isInteger(shares) || shares <= 0) return back("Issued shares must be a positive whole number.");
    if (holder.length < 2) return back("Enter the shareholder name.");
    if (beneficialOwner.length < 2) return back("Enter the beneficial owner name.");
    await deleteChildren(`APP#${id}`, "SHARE#");
    const shareId = randomUUID();
    await putChild(`APP#${id}`, `SHARE#${shareId}`, {
      id: shareId,
      application_id: id,
      holder_name: holder,
      share_count: shares,
      synthetic: false,
      entity: "shareholding",
    });
    await deleteChildren(`APP#${id}`, "BO#");
    const ownerId = randomUUID();
    await putChild(`APP#${id}`, `BO#${ownerId}`, {
      id: ownerId,
      application_id: id,
      full_name: beneficialOwner,
      control_basis: "shares",
      synthetic: false,
      entity: "beneficial_owner",
    });
    await updateApplication(id, session.customer.id, {
      company_details: {
        activity: cleanText(form.get("activity"), 300),
        office: cleanText(form.get("office"), 300),
        yearEnd: cleanText(form.get("year_end"), 40),
        shares,
      },
    });
  }

  if (step === "consent") {
    if (form.get("moi") !== "yes" || form.get("mandate") !== "yes" || form.get("accuracy") !== "yes") return back("Accept the MOI, mandate and accuracy declaration.");
    await updateApplication(id, session.customer.id, { status: "awaiting_consents" });
    await recordConsent(id, session.viewer.sub, "moi_and_accuracy", "v1", `consent:${id}`);
    await recordMandate(id, session.viewer.sub);
  }

  if (step === "checkout") {
    if (form.get("terms") !== "yes") return back("Accept the terms before payment.");
    const blocker = await checkoutBlocker(id);
    if (blocker) return back(blocker);
    const fresh = await getApplication(id, session.customer.id);
    if (!fresh) return new Response("Not found", { status: 404 });
    const tierValue = String(form.get("tier") ?? "");
    const tier = tierValue === "base" || tierValue === "plus" ? tierValue : null;
    const orderId = await checkoutApplication(
      session.customer.id,
      fresh,
      tier,
      form.get("domain") === "yes",
      form.get("email") === "yes" ? 1 : 0,
    );
    return Response.redirect(new URL(`/start/pay/${orderId}`, request.url), 303);
  }

  const next = nextStep[step];
  if (!next) return back("Unknown step.");
  return Response.redirect(new URL(`/app/register/${id}/${next}`, request.url), 303);
}
