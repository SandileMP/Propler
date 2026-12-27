const origin = process.env.SITE_ORIGIN?.trim() || "http://127.0.0.1:3000";
const secret = process.env.REMINDER_JOB_SECRET?.trim() ?? "";
if (!secret) {
  console.error("REMINDER_JOB_SECRET is not set");
  process.exit(1);
}
const response = await fetch(`${origin.replace(/\/$/, "")}/api/internal/reminders`, {
  method: "POST",
  headers: { "x-reminder-secret": secret },
});
const body = await response.text();
if (!response.ok) {
  console.error(body);
  process.exit(1);
}
console.log(body);
