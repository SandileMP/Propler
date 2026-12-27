import { randomUUID } from "node:crypto";
import { site } from "@/config/site";
import { csrfFailure } from "@/lib/csrf";
import { sql, sqlOne } from "@/lib/db";
import { completeInviteKyc, invitationByToken, recordConsent } from "@/lib/registration";
import { cleanText, isValidSaId } from "@/lib/validation";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const form = await request.formData();
  const token = String(form.get("token") ?? "");
  const idNumber = cleanText(form.get("id_number"), 13);
  const file = form.get("id_copy");
  const invite = await invitationByToken(token);
  if (!invite || form.get("consent") !== "yes" || !isValidSaId(idNumber)) {
    return Response.redirect(new URL(`/invite/${token}?error=Check+the+synthetic+ID+and+consent.`, request.url), 303);
  }
  if (!(file instanceof File) || file.size === 0 || file.size > site.maxUploadBytes || !site.allowedUploadTypes.includes(file.type as typeof site.allowedUploadTypes[number])) {
    return Response.redirect(new URL(`/invite/${token}?error=Upload+a+PDF,+JPEG+or+PNG+under+2+MB.`, request.url), 303);
  }
  const person = await sqlOne<{ customer_id: string }>("select customer_id from people where id = $1", [invite.person_id]);
  if (!person) return new Response("Not found", { status: 404 });
  const bytes = Buffer.from(await file.arrayBuffer());
  await sql(
    `insert into documents (id, customer_id, kind, filename, mime, byte_size, content, uploaded_by)
     values ($1,$2,'identity',$3,$4,$5,$6,$7)`,
    [randomUUID(), person.customer_id, file.name.slice(0, 180), file.type, file.size, bytes, "invitee"],
  );
  const result = await completeInviteKyc(token, idNumber, form.get("pep") === "yes");
  if (result !== "ok") {
    return Response.redirect(new URL(`/invite/${token}?error=Sample+KYC+needs+review+or+failed.`, request.url), 303);
  }
  await recordConsent(invite.application_id, invite.person_id, "director_consent", "v1", `director:${invite.person_id}`);
  return Response.redirect(new URL(`/invite/${token}?done=1`, request.url), 303);
}
