import { sql } from "@/lib/db";
import { requireCustomer } from "@/lib/require-customer";

export async function GET() {
  const session = await requireCustomer();
  if (!session) return new Response("Sign in required", { status: 401 });
  const rows = await sql<{ title: string; due_on: string }>(
    `select i.title, i.due_on from compliance_items i join companies c on c.id = i.company_id where c.customer_id = $1`,
    [session.customer.id],
  );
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
