import { sendTemplate } from "@/lib/email/send";
import { claimReminder, getCustomer, listCompanies } from "@/lib/data";
import { holidaySet } from "@/lib/holidays";
import { daysUntil, deriveDeadlines, reminderOffsets } from "./calendar";
import { refreshCompanyCalendar } from "./sync";

export async function runReminderJob(today = new Date()): Promise<{ sent: number; skipped: number }> {
  const holidays = holidaySet();
  const companies = await listCompanies();
  let sent = 0;
  let skipped = 0;
  for (const company of companies) {
    const incorporated = company.incorporated_on ? String(company.incorporated_on).slice(0, 10) : "";
    if (!incorporated) continue;
    await refreshCompanyCalendar(String(company.id));
    const customer = await getCustomer(String(company.customer_id));
    const email = String(customer?.email ?? "");
    for (const deadline of deriveDeadlines(incorporated, holidays, today)) {
      const offset = daysUntil(deadline.dueOn, today);
      if (!reminderOffsets().includes(offset)) continue;
      const claimed = await claimReminder(String(company.id), deadline.kind, deadline.dueOn, offset);
      if (!claimed) {
        skipped += 1;
        continue;
      }
      await sendTemplate({
        customerId: String(company.customer_id),
        to: email,
        template: { kind: "deadline_reminder", title: deadline.title, dueOn: deadline.dueOn, daysBefore: offset },
      });
      sent += 1;
    }
  }
  return { sent, skipped };
}
