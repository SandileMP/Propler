import { Forbidden, SignInGate } from "@/components/SignInGate";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { sql } from "@/lib/db";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  if (!(await getViewer()).verified) return <SignInGate />;
  if (!(await requireStaff())) return <Forbidden />;
  const rows = await sql<{ display_name: string; email: string }>("select display_name, email from customers order by created_at desc limit 100");
  return (
    <div className="wrap">
      <H1>Customers</H1>
      <ul>{rows.map((row) => <li key={row.email + row.display_name}>{row.display_name} · {row.email}</li>)}</ul>
    </div>
  );
}
