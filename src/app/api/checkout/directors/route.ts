import { publicCheckoutClosed } from "@/config/launch";
import { getOrCreateDraft, saveDraft } from "@/lib/checkout";
import { csrfFailure } from "@/lib/csrf";
import { saveUploadedDocument, uploadAllowed } from "@/lib/documents/store";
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
  const idCopy = form.get("id_copy");
  const selfie = form.get("selfie");
  const proofOfAddress = form.get("proof_of_address");

  const idOk = idKind === "sa_id" ? isValidSaId(idNumber) : /^[A-Z0-9]{6,12}$/i.test(idNumber);
  if (fullName.length < 3 || !idOk || !isEmail(email) || !isSaMobile(mobile) || address.length < 8 || registered.length < 8) {
    return Response.redirect(new URL("/start/directors?error=Check+the+director+details.+A+South+African+ID+must+pass+the+checksum.", request.url), 303);
  }
  if (!(idCopy instanceof File) || !uploadAllowed(idCopy) || !(selfie instanceof File) || !uploadAllowed(selfie) || !(proofOfAddress instanceof File) || !uploadAllowed(proofOfAddress)) {
    return Response.redirect(new URL("/start/directors?error=Upload+an+ID+copy,+a+selfie+and+proof+of+address+as+PDF,+JPEG+or+PNG+under+2+MB.", request.url), 303);
  }

  const idDocumentId = await saveUploadedDocument({
    customerId: session.customer.id,
    kind: "identity",
    filename: idCopy.name,
    mime: idCopy.type,
    bytes: Buffer.from(await idCopy.arrayBuffer()),
    uploadedBy: session.viewer.sub,
  });
  const selfieDocumentId = await saveUploadedDocument({
    customerId: session.customer.id,
    kind: "selfie",
    filename: selfie.name,
    mime: selfie.type,
    bytes: Buffer.from(await selfie.arrayBuffer()),
    uploadedBy: session.viewer.sub,
  });
  const proofOfAddressDocumentId = await saveUploadedDocument({
    customerId: session.customer.id,
    kind: "proof_of_address",
    filename: proofOfAddress.name,
    mime: proofOfAddress.type,
    bytes: Buffer.from(await proofOfAddress.arrayBuffer()),
    uploadedBy: session.viewer.sub,
  });

  const draft = await getOrCreateDraft(session.customer.id);
  await saveDraft(draft.id, {
    directors: [{ fullName, idKind, idNumber, email, mobile, address, idDocumentId, selfieDocumentId, proofOfAddressDocumentId }],
    shareholders: [{ fullName, sharePercent: 100 }],
    registered_address: registered,
    step: "review",
  });
  return Response.redirect(new URL("/start/review", request.url), 303);
}
