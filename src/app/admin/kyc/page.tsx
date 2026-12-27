import { Forbidden, SignInGate } from "@/components/SignInGate";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { sql } from "@/lib/db";
import { canSeeFullId } from "@/lib/roles";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function AdminKycPage() {
  const staff = await requireStaff();
  if (!(await getViewer()).verified) return <SignInGate />;
  if (!staff) return <Forbidden />;
  const rows = await sql<{ person_id: string; full_name: string; id_hint: string; status: string; liveness_status: string; review_note: string }>(
    `select k.person_id, p.full_name, p.id_hint, k.status, k.liveness_status, k.review_note
     from person_kyc k join people p on p.id = k.person_id order by k.created_at desc`,
  );
  return (
    <div className="wrap">
      <H1>KYC review</H1>
      <p>Sandbox checks use synthetic data only. They are not a Home Affairs or FICA verification. ID numbers stay masked unless the viewer is an admin or compliance officer.</p>
      <ul>
        {rows.map((row) => (
          <li key={row.person_id}>
            <p>{row.full_name} · {canSeeFullId(staff.role) ? row.id_hint : "hidden"} · {row.status} · liveness {row.liveness_status}</p>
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
