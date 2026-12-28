import { csrfFailure } from "@/lib/csrf";
import { getPerson } from "@/lib/data";
import { saveUploadedDocument, uploadAllowed } from "@/lib/documents/store";
import { completeInviteKyc, invitationByToken, recordConsent } from "@/lib/registration";
import { cleanText, isValidSaId } from "@/lib/validation";

function uploadedFile(value: FormDataEntryValue | null): File | null {
  return value instanceof File && uploadAllowed(value) ? value : null;
}

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const form = await request.formData();
  const token = String(form.get("token") ?? "");
  const idNumber = cleanText(form.get("id_number"), 13);
  const idCopy = uploadedFile(form.get("id_copy"));
  const selfie = uploadedFile(form.get("selfie"));
  const proofOfAddress = uploadedFile(form.get("proof_of_address"));
  const invite = await invitationByToken(token);
  if (!invite || form.get("consent") !== "yes" || !isValidSaId(idNumber)) {
    return Response.redirect(new URL(`/invite/${token}?error=${encodeURIComponent("Check the South African ID number and consent.")}`, request.url), 303);
  }
  if (!idCopy || !selfie || !proofOfAddress) {
    return Response.redirect(new URL(`/invite/${token}?error=${encodeURIComponent("Upload an ID copy, a selfie and proof of address as PDF, JPEG or PNG under 2 MB.")}`, request.url), 303);
  }
  const person = await getPerson(invite.person_id);
  if (!person) return new Response("Not found", { status: 404 });
  const customerId = String(person.customer_id);
  const documentIds: Record<string, string> = {};
  for (const [kind, file] of [
    ["identity", idCopy],
    ["selfie", selfie],
    ["proof_of_address", proofOfAddress],
  ] as const) {
    documentIds[kind] = await saveUploadedDocument({
      customerId,
      kind,
      filename: file.name,
      mime: file.type,
      bytes: Buffer.from(await file.arrayBuffer()),
      uploadedBy: "invitee",
    });
  }
  const result = await completeInviteKyc(token, idNumber, form.get("pep") === "yes", {
    idDocumentId: documentIds.identity,
    selfieDocumentId: documentIds.selfie,
    proofOfAddressDocumentId: documentIds.proof_of_address,
  });
  if (result !== "ok") {
    return Response.redirect(new URL(`/invite/${token}?error=${encodeURIComponent("The identity check needs review or failed.")}`, request.url), 303);
  }
  await recordConsent(invite.application_id, invite.person_id, "director_consent", "v1", `director:${invite.person_id}`);
  return Response.redirect(new URL(`/invite/${token}?done=1`, request.url), 303);
}
