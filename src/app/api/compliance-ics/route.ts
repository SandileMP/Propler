import { listCompaniesByCustomer, listComplianceItems } from "@/lib/data";
import { requireCustomer } from "@/lib/require-customer";

export async function GET() {
  const session = await requireCustomer();
  if (!session) return new Response("Sign in required", { status: 401 });
  const companies = await listCompaniesByCustomer(session.customer.id);
  const rows: { title: string; due_on: string }[] = [];
  for (const company of companies) {
    for (const item of await listComplianceItems(String(company.id))) {
      rows.push({ title: String(item.title ?? ""), due_on: String(item.due_on ?? "") });
    }
  }
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//BusinessSetup//EN"];
  for (const row of rows) {
    const day = String(row.due_on).slice(0, 10).replace(/-/g, "");
    lines.push("BEGIN:VEVENT", `DTSTART;VALUE=DATE:${day}`, `SUMMARY:${row.title.replace(/\n/g, " ")}`, "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return new Response(lines.join("\r\n"), {
    headers: { "content-type": "text/calendar; charset=utf-8", "cache-control": "private, no-store" },
  });
}
