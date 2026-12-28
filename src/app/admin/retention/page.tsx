import { Forbidden, SignInGate } from "@/components/SignInGate";
import { retention } from "@/config/retention";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { listWaitlist } from "@/lib/data";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function RetentionPage() {
  if (!(await getViewer()).verified) return <SignInGate />;
  const staff = await requireStaff();
  if (!staff) return <Forbidden />;
  const cutoff = new Date(Date.now() - retention.waitlistDays * 24 * 60 * 60 * 1000).toISOString();
  const waitlistCount = (await listWaitlist()).filter((row) => String(row.created_at ?? "") < cutoff).length;
  return (
    <div className="wrap">
      <H1>Retention</H1>
      <p>Waitlist and contact: {retention.waitlistDays} days. Documents, audit and privacy requests: {retention.documentDays} days. Reminders: {retention.reminderDays} days.</p>
      <p>Waitlist rows past retention: {waitlistCount}.</p>
      {staff.role === "admin" ? (
        <form method="post" action="/api/admin/retention">
          <button className="primary" type="submit">Delete waitlist and contact rows past retention</button>
        </form>
      ) : <p>Only an admin can run deletion.</p>}
    </div>
  );
}
