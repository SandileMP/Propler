import { randomUUID } from "node:crypto";
import { sql, sqlOne } from "@/lib/db";
import { deriveDeadlines } from "./calendar";

export async function refreshCompanyCalendar(companyId: string): Promise<void> {
  const company = await sqlOne<{ incorporated_on: string | null }>(
    "select incorporated_on::text as incorporated_on from companies where id = $1",
    [companyId],
  );
  if (!company?.incorporated_on) return;
  const holidays = new Set(
    (await sql<{ holiday_on: string }>("select holiday_on::text as holiday_on from public_holidays")).map((row) => row.holiday_on.slice(0, 10)),
  );
  for (const deadline of deriveDeadlines(company.incorporated_on.slice(0, 10), holidays)) {
    const existing = await sqlOne<{ id: string }>(
      "select id from compliance_items where company_id = $1 and kind = $2",
      [companyId, deadline.kind],
    );
    if (existing) {
      await sql("update compliance_items set title = $2, due_on = $3, notes = $4 where id = $1", [
        existing.id,
        deadline.title,
        deadline.dueOn,
        "Derived from the incorporation date. Confirm the filing window before relying on this reminder.",
      ]);
    } else {
      await sql(
        `insert into compliance_items (id, company_id, kind, title, due_on, status, notes, sample)
         values ($1,$2,$3,$4,$5,'upcoming',$6,false)`,
        [
          randomUUID(),
          companyId,
          deadline.kind,
          deadline.title,
          deadline.dueOn,
          "Derived from the incorporation date. Confirm the filing window before relying on this reminder.",
        ],
      );
    }
  }
}
