import { randomUUID } from "node:crypto";
import { getCompany, getComplianceItem, putComplianceItem } from "@/lib/data";
import { holidaySet } from "@/lib/holidays";
import { deriveDeadlines } from "./calendar";

export async function refreshCompanyCalendar(companyId: string): Promise<void> {
  const company = await getCompany(companyId);
  const incorporated = company?.incorporated_on ? String(company.incorporated_on).slice(0, 10) : "";
  if (!incorporated) return;
  for (const deadline of deriveDeadlines(incorporated, holidaySet())) {
    const existing = await getComplianceItem(companyId, deadline.kind);
    await putComplianceItem({
      id: String(existing?.id ?? randomUUID()),
      company_id: companyId,
      kind: deadline.kind,
      title: deadline.title,
      due_on: deadline.dueOn,
      status: String(existing?.status ?? "upcoming"),
      notes: "Derived from the incorporation date. Confirm the filing window before relying on this reminder.",
      sample: false,
    });
  }
}
