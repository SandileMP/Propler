import { randomUUID } from "node:crypto";
import { sendTemplate } from "@/lib/email/send";
import { sql, sqlOne } from "@/lib/db";
import { daysUntil, deriveDeadlines, reminderOffsets } from "./calendar";
import { refreshCompanyCalendar } from "./sync";

export async function runReminderJob(today = new Date()): Promise<{ sent: number; skipped: number }> {
  const holidays = new Set(
    (await sql<{ holiday_on: string }>("select holiday_on::text as holiday_on from public_holidays")).map((row) => row.holiday_on.slice(0, 10)),
  );
  const companies = await sql<{ id: string; customer_id: string; incorporated_on: string | null; email: string }>(
    `select c.id, c.customer_id, c.incorporated_on::text as incorporated_on, u.email
     from companies c join customers u on u.id = c.customer_id
     where c.incorporated_on is not null`,
  );
  let sent = 0;
  let skipped = 0;
  for (const company of companies) {
    if (!company.incorporated_on) continue;
    await refreshCompanyCalendar(company.id);
    for (const deadline of deriveDeadlines(company.incorporated_on.slice(0, 10), holidays, today)) {
      const offset = daysUntil(deadline.dueOn, today);
      if (!reminderOffsets().includes(offset)) continue;
      const claimed = await sqlOne<{ id: string }>(
        `insert into reminder_sends (id, company_id, kind, due_on, offset_days)
         values ($1,$2,$3,$4,$5)
         on conflict (company_id, kind, due_on, offset_days) do nothing
         returning id`,
        [randomUUID(), company.id, deadline.kind, deadline.dueOn, offset],
      );
      if (!claimed) {
        skipped += 1;
        continue;
      }
      await sendTemplate({
        customerId: company.customer_id,
        to: company.email,
        template: { kind: "deadline_reminder", title: deadline.title, dueOn: deadline.dueOn, daysBefore: offset },
      });
      sent += 1;
    }
  }
  return { sent, skipped };
}
