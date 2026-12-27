import { Forbidden, SignInGate } from "@/components/SignInGate";
import { retention } from "@/config/retention";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { sqlOne } from "@/lib/db";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function RetentionPage() {
  if (!(await getViewer()).verified) return <SignInGate />;
  const staff = await requireStaff();
  if (!staff) return <Forbidden />;
  const waitlist = await sqlOne<{ count: string }>(
    "select count(*)::text as count from waitlist_entries where created_at < now() - ($1 || ' days')::interval",
    [String(retention.waitlistDays)],
  );
  return (
    <div className="wrap">
      <H1>Retention</H1>
      <p>Waitlist and contact: {retention.waitlistDays} days. Documents, audit and privacy requests: {retention.documentDays} days. Reminders: {retention.reminderDays} days.</p>
      <p>Waitlist rows past retention: {waitlist?.count ?? "0"}.</p>
      {staff.role === "admin" ? (
        <form method="post" action="/api/admin/retention">
          <button className="primary" type="submit">Delete waitlist and contact rows past retention</button>
        </form>
      ) : <p>Only an admin can run deletion.</p>}
    </div>
  );
}
