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
  const rows = await sql<{ full_name: string; id_hint: string; status: string }>(
    `select p.full_name, p.id_hint, k.status from person_kyc k join people p on p.id = k.person_id order by k.created_at desc`,
  );
  return (
    <div className="wrap">
      <H1>KYC review</H1>
      <p>ID numbers are masked unless the viewer is an admin or compliance officer. Sample checks only.</p>
      <ul>{rows.map((row) => <li key={row.full_name + row.id_hint}>{row.full_name} · {canSeeFullId(staff.role) ? row.id_hint : "hidden"} · {row.status}</li>)}</ul>
    </div>
  );
}
