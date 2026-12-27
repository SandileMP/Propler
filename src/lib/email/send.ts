import { randomUUID } from "node:crypto";
import { sql, sqlOne } from "@/lib/db";
import { log } from "@/lib/log";
import { getEmailProvider } from "./index";
import { renderEmail, type EmailTemplate } from "./templates";

export async function sendTemplate(input: {
  customerId: string;
  to: string;
  template: EmailTemplate;
}): Promise<void> {
  if (!input.to) return;
  const rendered = renderEmail(input.template);
  const sent = await getEmailProvider().send({ to: input.to, subject: rendered.subject, text: rendered.text });
  await sql(
    `insert into notifications (id, customer_id, channel, template, body) values ($1,$2,'email',$3,$4)`,
    [randomUUID(), input.customerId, input.template.kind, `${sent.provider}:${rendered.subject}`],
  );
}

export async function notifyCustomer(customerId: string, template: EmailTemplate): Promise<void> {
  const customer = await sqlOne<{ email: string }>("select email from customers where id = $1", [customerId]);
  if (!customer?.email) return;
  try {
    await sendTemplate({ customerId, to: customer.email, template });
  } catch (error) {
    log.error("email send failed", { template: template.kind, reason: error instanceof Error ? error.message : "unknown" });
  }
}
