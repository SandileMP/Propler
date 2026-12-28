import { Forbidden, SignInGate } from "@/components/SignInGate";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { getPerson, listKyc } from "@/lib/data";
import { canSeeFullId } from "@/lib/roles";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

function text(value: unknown): string {
  return value == null ? "" : String(value);
}

function DocumentLink({ id, label }: { id: string; label: string }) {
  if (!id) return <span>{label}: missing</span>;
  return <a href={`/api/documents/${id}`}>{label}</a>;
}

export default async function AdminKycPage() {
  const staff = await requireStaff();
  if (!(await getViewer()).verified) return <SignInGate />;
  if (!staff) return <Forbidden />;
  const rows = [];
  for (const kyc of await listKyc()) {
    const personId = text(kyc.person_id) || text(kyc.id);
    const person = personId ? await getPerson(personId) : null;
    rows.push({
      person_id: personId,
      full_name: text(person?.full_name),
      surname: text(person?.surname),
      id_hint: text(person?.id_hint),
      status: text(kyc.status),
      liveness_status: text(kyc.liveness_status),
      review_note: text(kyc.review_note),
      id_document_id: text(kyc.id_document_id),
      selfie_document_id: text(kyc.selfie_document_id),
      proof_of_address_document_id: text(kyc.proof_of_address_document_id),
    });
  }
  return (
    <div className="wrap">
      <H1>KYC review</H1>
      <p>Launch KYC is manual. The operator reviews the uploaded ID, selfie and proof of address. ID numbers stay masked unless the viewer is an admin or compliance officer.</p>
      <ul>
        {rows.map((row) => (
          <li key={row.person_id}>
            <p>{row.full_name} {row.surname} · {canSeeFullId(staff.role) ? row.id_hint : "hidden"} · {row.status} · liveness {row.liveness_status}</p>
            <p className="small">
              <DocumentLink id={row.id_document_id} label="ID copy" />
              {" · "}
              <DocumentLink id={row.selfie_document_id} label="Selfie" />
              {" · "}
              <DocumentLink id={row.proof_of_address_document_id} label="Proof of address" />
            </p>
            {row.review_note ? <p className="small">{row.review_note}</p> : null}
            <form method="post" action="/api/admin/kyc">
              <input type="hidden" name="person_id" value={row.person_id} />
              <div className="field"><label htmlFor={`note-${row.person_id}`}>Review note</label><input id={`note-${row.person_id}`} name="note" /></div>
              <button className="primary" type="submit" name="action" value="approve">Approve</button>
              <button type="submit" name="action" value="resubmit">Ask for resubmission</button>
              <button type="submit" name="action" value="reject">Reject</button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
