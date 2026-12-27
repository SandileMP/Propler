import { runReminderJob } from "@/lib/compliance/reminders";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const expected = process.env.REMINDER_JOB_SECRET?.trim() ?? "";
  const given = request.headers.get("x-reminder-secret") ?? "";
  if (!expected || given !== expected) return new Response("Forbidden", { status: 403 });
  const result = await runReminderJob();
  return Response.json(result);
}
