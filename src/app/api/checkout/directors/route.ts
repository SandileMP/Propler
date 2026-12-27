import { randomUUID } from "node:crypto";
import { publicCheckoutClosed } from "@/config/launch";
import { site } from "@/config/site";
import { getOrCreateDraft, saveDraft } from "@/lib/checkout";
import { csrfFailure } from "@/lib/csrf";
import { sql } from "@/lib/db";
import { requireCustomer } from "@/lib/require-customer";
import { cleanText, isEmail, isSaMobile, isValidSaId } from "@/lib/validation";

export async function POST(request: Request) {
  const closed = publicCheckoutClosed();
  if (closed) return closed;
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const session = await requireCustomer();
  if (!session) return new Response("Sign in required", { status: 401 });
  const form = await request.formData();
  const fullName = cleanText(form.get("fullName"), 160);
  const idKind = form.get("idKind") === "passport" ? "passport" : "sa_id";
  const idNumber = cleanText(form.get("idNumber"), 20);
  const email = cleanText(form.get("email"), 200);
  const mobile = cleanText(form.get("mobile"), 20);
  const address = cleanText(form.get("address"), 400);
  const reuse = form.get("reuse") === "yes";
  const registered = reuse ? address : cleanText(form.get("registered_address"), 400);
  const file = form.get("id_copy");

  const idOk = idKind === "sa_id" ? isValidSaId(idNumber) : /^[A-Z0-9]{6,12}$/i.test(idNumber);
  if (fullName.length < 3 || !idOk || !isEmail(email) || !isSaMobile(mobile) || address.length < 8 || registered.length < 8) {
    return Response.redirect(new URL("/start/directors?error=Check+the+director+details.+A+sample+SA+ID+must+pass+the+checksum.", request.url), 303);
  }
  if (!(file instanceof File) || file.size === 0 || file.size > site.maxUploadBytes || !site.allowedUploadTypes.includes(file.type as typeof site.allowedUploadTypes[number])) {
    return Response.redirect(new URL("/start/directors?error=Upload+an+ID+copy+as+PDF,+JPEG+or+PNG+under+2+MB.", request.url), 303);
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  await sql(
    `insert into documents (id, customer_id, kind, filename, mime, byte_size, content, uploaded_by)
     values ($1, $2, 'identity', $3, $4, $5, $6, $7)`,
    [randomUUID(), session.customer.id, file.name.slice(0, 180), file.type, file.size, bytes, session.viewer.sub],
  );

  const draft = await getOrCreateDraft(session.customer.id);
  await saveDraft(draft.id, {
    directors: [{ fullName, idKind, idNumber, email, mobile, address }],
    shareholders: [{ fullName, sharePercent: 100 }],
    registered_address: registered,
    step: "review",
  });
  return Response.redirect(new URL("/start/review", request.url), 303);
}
